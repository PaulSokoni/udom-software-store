from rest_framework import serializers
from .models import StoreCategory, SoftwareApp, AppScreenshot, AppDownload, AppReview
from accounts.serializers import UserSerializer


class StoreCategorySerializer(serializers.ModelSerializer):
    app_count = serializers.SerializerMethodField()

    def get_app_count(self, obj):
        return obj.apps.filter(status='approved').count()

    class Meta:
        model  = StoreCategory
        fields = ['id', 'name', 'slug', 'description', 'icon_name', 'color', 'app_count']


class AppScreenshotSerializer(serializers.ModelSerializer):
    class Meta:
        model  = AppScreenshot
        fields = ['id', 'image', 'order']


class AppReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True)

    class Meta:
        model  = AppReview
        fields = ['id', 'user_name', 'rating', 'comment', 'created_at']
        read_only_fields = ['id', 'user_name', 'created_at']


class SoftwareAppListSerializer(serializers.ModelSerializer):
    category_name    = serializers.CharField(source='category.name', read_only=True)
    category_color   = serializers.CharField(source='category.color', read_only=True)
    submitted_by_name = serializers.CharField(source='submitted_by.full_name', read_only=True)
    file_size_display = serializers.CharField(read_only=True)
    icon_url          = serializers.SerializerMethodField()

    def get_icon_url(self, obj):
        request = self.context.get('request')
        if obj.icon and request:
            return request.build_absolute_uri(obj.icon.url)
        return None

    class Meta:
        model  = SoftwareApp
        fields = [
            'id', 'name', 'slug', 'short_description', 'category', 'category_name',
            'category_color', 'platform', 'app_type', 'version', 'icon_url',
            'file_size_display', 'status', 'submitted_by_name', 'download_count',
            'rating_avg', 'review_count', 'tags', 'is_featured',
            'requires_subscription', 'created_at',
        ]


class SoftwareAppDetailSerializer(serializers.ModelSerializer):
    category_name     = serializers.CharField(source='category.name', read_only=True)
    category_color    = serializers.CharField(source='category.color', read_only=True)
    submitted_by_name = serializers.CharField(source='submitted_by.full_name', read_only=True)
    file_size_display = serializers.CharField(read_only=True)
    icon_url          = serializers.SerializerMethodField()
    screenshots       = AppScreenshotSerializer(many=True, read_only=True)
    recent_reviews    = serializers.SerializerMethodField()

    def get_icon_url(self, obj):
        request = self.context.get('request')
        if obj.icon and request:
            return request.build_absolute_uri(obj.icon.url)
        return None

    def get_recent_reviews(self, obj):
        reviews = obj.reviews.select_related('user').order_by('-created_at')[:5]
        return AppReviewSerializer(reviews, many=True).data

    class Meta:
        model  = SoftwareApp
        fields = [
            'id', 'name', 'slug', 'short_description', 'description',
            'category', 'category_name', 'category_color',
            'platform', 'app_type', 'version', 'icon_url', 'screenshots',
            'external_url', 'file_size_display', 'status',
            'submitted_by_name', 'download_count', 'rating_avg', 'review_count',
            'tags', 'is_featured', 'requires_subscription',
            'created_at', 'updated_at', 'recent_reviews',
        ]


class SoftwareAppCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = SoftwareApp
        fields = [
            'name', 'short_description', 'description', 'category',
            'platform', 'app_type', 'version', 'icon', 'download_file',
            'external_url', 'tags',
        ]

    def create(self, validated_data):
        validated_data['submitted_by'] = self.context['request'].user
        validated_data['status'] = SoftwareApp.Status.PENDING
        if validated_data.get('download_file'):
            f = validated_data['download_file']
            validated_data['file_size_bytes'] = f.size
        return super().create(validated_data)
