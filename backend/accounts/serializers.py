from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .models import User

INTERNAL_DOMAINS = {'udom.ac.tz', 'students.udom.ac.tz'}

def is_internal_email(email):
    domain = email.split('@')[-1].lower() if '@' in email else ''
    return domain in INTERNAL_DOMAINS

class RegisterSerializer(serializers.ModelSerializer):
    password  = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model  = User
        fields = ['email', 'registration_number', 'full_name', 'role',
                  'department', 'phone', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        email = validated_data.get('email', '')
        validated_data['is_external'] = not is_internal_email(email)
        return User.objects.create_user(**validated_data)

class LoginSerializer(serializers.Serializer):
    registration_number = serializers.CharField()
    password            = serializers.CharField(write_only=True)

    def validate(self, data):
        reg_number = data['registration_number'].strip()
        password   = data['password']

        try:
            user_obj = User.objects.get(registration_number=reg_number)
        except User.DoesNotExist:
            raise serializers.ValidationError('Invalid registration number or password.')

        # Verify password via Django's auth backend (USERNAME_FIELD = email)
        user = authenticate(email=user_obj.email, password=password)
        if not user:
            raise serializers.ValidationError('Invalid registration number or password.')
        if user.is_locked:
            raise serializers.ValidationError('Account is locked. Contact administrator.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')

        refresh = RefreshToken.for_user(user)
        return {
            'user':    UserSerializer(user).data,
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
        }

class UserSerializer(serializers.ModelSerializer):
    projects_count  = serializers.SerializerMethodField()
    pending_reviews = serializers.SerializerMethodField()
    total_downloads = serializers.SerializerMethodField()

    class Meta:
        model  = User
        fields = ['id', 'email', 'registration_number', 'full_name',
                  'role', 'department', 'phone', 'profile_picture',
                  'is_verified', 'is_external', 'subscription_status',
                  'subscription_expires', 'date_joined',
                  'projects_count', 'pending_reviews', 'total_downloads']
        read_only_fields = ['id', 'date_joined', 'is_verified', 'is_external',
                            'subscription_status', 'subscription_expires',
                            'projects_count', 'pending_reviews', 'total_downloads']

    def get_projects_count(self, obj):
        return obj.projects_authored.count()

    def get_pending_reviews(self, obj):
        return obj.projects_authored.filter(status='pending').count()

    def get_total_downloads(self, obj):
        return sum(obj.projects_authored.values_list('download_count', flat=True) or [0])
