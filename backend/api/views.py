import json
import pandas as pd
from rest_framework import viewsets, generics
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.contrib.auth.models import User
from .models import Crop, SoilType, WaterCalculation, CropDataset
from .serializers import (
    CropSerializer,
    SoilTypeSerializer,
    WaterCalculationSerializer,
    UserSerializer,
    EmailOrUsernameTokenObtainPairSerializer,
)
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.files.storage import default_storage
from .rag_engine import process_dataset, ask_chatbot
import requests
from datetime import datetime, timedelta

class UserCreateView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]
    authentication_classes = []


class EmailOrUsernameTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailOrUsernameTokenObtainPairSerializer

# this sends the list of crops to reat
class CropViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Crop.objects.all()
    serializer_class = CropSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

# this sends the list of soil type to react
class SoilTypeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SoilType.objects.all()
    serializer_class = SoilTypeSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    
class WaterCalculationViewSet(viewsets.ModelViewSet):
    serializer_class = WaterCalculationSerializer
    permission_classes = [IsAuthenticated] # FIXED: permission_classes (plural)

    def get_queryset(self):
        return WaterCalculation.objects.filter(user=self.request.user).order_by('-created_at')

    # this function is triggered when React clicks "Calculate"
    def perform_create(self, serializer):
        # 1. get the crop, soil and area the user selected
        crop = serializer.validated_data['crop']
        soil = serializer.validated_data['soil_type'] # FIXED: The database field is 'soil_type', not 'soil'
        area = serializer.validated_data['land_area']

        # 2. base water required per hectare 
        base_water_per_hectare = 1000

        # 3. the maths (base * area * crop factor / soil retention)
        final_water = (base_water_per_hectare * area * crop.water_factor) / soil.retention_factor

        #4. save it to the database with the logged-in user and the final result attached
        serializer.save(
            user = self.request.user,
            total_water_liters = final_water
        )


class ChatbotView(APIView):
    # this parser allows django to accept images/files alongside text
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        # extract text, uploaded media, and optional live dashboard context from FormData
        user_query = request.data.get('message', '')
        media_file = request.FILES.get('media')
        raw_context = request.data.get('context')

        farm_context = None
        if raw_context:
            try:
                farm_context = json.loads(raw_context)
            except json.JSONDecodeError:
                farm_context = None

        if not user_query and not media_file:
            return Response({"error": "No message or file provided"}, status=400)

        # Ask the AI!, passing text, picture, and active farm context
        ai_response = ask_chatbot(user_query, media_file, farm_context=farm_context)
        return Response({"reply": ai_response}, status=200)


class WeatherView(APIView):
    """Fetch weather data from Open-Meteo API"""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        lat = request.GET.get('lat')
        lon = request.GET.get('lon')

        if not lat or not lon:
            return Response({"error": "lat and lon parameters are required"}, status=400)

        try:
            lat = float(lat)
            lon = float(lon)
        except ValueError:
            return Response({"error": "Invalid lat/lon values"}, status=400)

        # Open-Meteo API call
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": lat,
            "longitude": lon,
            "current_weather": "true",
            "hourly": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
            "daily": "temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum,wind_speed_10m_max",
            "timezone": "auto",
            "forecast_days": 7,
        }

        try:
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()

            # Format response to match frontend expectations
            current = data.get("current_weather", {})
            daily = data.get("daily", {})

            # Get weather code description
            weather_codes = {
                0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
                45: "Fog", 48: "Depositing rime fog",
                51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
                56: "Light freezing drizzle", 57: "Dense freezing drizzle",
                61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
                66: "Light freezing rain", 67: "Heavy freezing rain",
                71: "Slight snow fall", 73: "Moderate snow fall", 75: "Heavy snow fall",
                77: "Snow grains",
                80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
                85: "Slight snow showers", 86: "Heavy snow showers",
                95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail"
            }

            weather_code = current.get("weathercode", 0)

            result = {
                "temperature": current.get("temperature", 20),
                "humidity": daily.get("relative_humidity_2m_mean", [50])[0] if daily.get("relative_humidity_2m_mean") else 50,
                "precipitation": current.get("precipitation", 0),
                "wind_speed": current.get("windspeed", 0),
                "weather_code": weather_code,
                "latitude": lat,
                "longitude": lon,
                "timezone": data.get("timezone", "UTC"),
                "daily": {
                    "time": daily.get("time", []),
                    "temperature_2m_max": daily.get("temperature_2m_max", []),
                    "temperature_2m_min": daily.get("temperature_2m_min", []),
                    "relative_humidity_2m_mean": daily.get("relative_humidity_2m_mean", []),
                    "precipitation_sum": daily.get("precipitation_sum", []),
                    "wind_speed_10m_max": daily.get("wind_speed_10m_max", []),
                }
            }

            return Response(result)

        except requests.RequestException as e:
            return Response({"error": f"Weather service unavailable: {str(e)}"}, status=503)
        except Exception as e:
            return Response({"error": f"Failed to fetch weather: {str(e)}"}, status=500)