from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.models import User
from django.db.models import Q
from .models import Crop, SoilType, WaterCalculation

class CropSerializer(serializers.ModelSerializer):
    class Meta:
        model = Crop
        fields = '__all__' #this tells the Django to convert every column in the crop table into JSON

class SoilTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = SoilType
        fields = '__all__'

class WaterCalculationSerializer(serializers.ModelSerializer):
    #this automatically includes crop name and soil name in JSON
    #Instead of just sending their ID numbers to frontend
    crop_name = serializers.CharField(source='crop.name', read_only=True)
    soil_name = serializers.CharField(source='soil_type.name', read_only=True)
    soil_retention = serializers.FloatField(source='soil_type.retention_factor', read_only=True)
    crop_factor = serializers.FloatField(source='crop.water_factor', read_only=True)

    class Meta:
        model = WaterCalculation
        fields = [
            'id', 'user', 'crop', 'crop_name', 'crop_factor', 'soil_type', 'soil_name', 'soil_retention', 'land_area',
            'total_water_liters', 'created_at'
        ]

        # we will tell django not to force the user to provide total_water_liters
        # because django will calculate them 
        read_only_fields = ['user', 'total_water_liters', 'created_at'] 

class EmailOrUsernameTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Allow authentication using either username or email (case-insensitive)."""

    def validate(self, attrs):
        identifier = attrs.get(self.username_field, '').strip()
        if identifier:
            user = User.objects.filter(
                Q(username__iexact=identifier) | Q(email__iexact=identifier)
            ).first()
            if user:
                attrs[self.username_field] = user.username
        data = super().validate(attrs)
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'full_name': f"{self.user.first_name} {self.user.last_name}".strip() or self.user.username,
        }
        return data


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    username = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'full_name', 'password']
        extra_kwargs = {
            'password': {'write_only': True, 'min_length': 8},
        }

    def validate(self, attrs):
        email = (attrs.get('email') or '').strip().lower()
        username = (attrs.get('username') or '').strip()

        if not email and not username:
            raise serializers.ValidationError({'email': 'Email address or username is required.'})

        if email and User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError({'email': 'An account with this email already exists.'})

        if not username:
            username = email

        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError({'username': 'An account with this username already exists.'})

        attrs['email'] = email
        attrs['username'] = username
        return attrs

    def create(self, validated_data):
        full_name = validated_data.pop('full_name', '')
        email = validated_data.pop('email', '')
        name_parts = full_name.strip().split(' ') if full_name.strip() else []
        first_name = name_parts[0] if len(name_parts) >= 1 else ''
        last_name = " ".join(name_parts[1:]) if len(name_parts) > 1 else ''

        user = User.objects.create_user(
            username=validated_data['username'],
            email=email,
            password=validated_data['password'],
            first_name=first_name,
            last_name=last_name,
        )
        return user

    