from django.contrib import admin
from .models import StoreCategory, SoftwareApp, AppScreenshot, AppDownload, AppReview


@admin.register(StoreCategory)
class StoreCategoryAdmin(admin.ModelAdmin):
    list_display        = ['name', 'slug', 'icon_name', 'color']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(SoftwareApp)
class SoftwareAppAdmin(admin.ModelAdmin):
    list_display        = ['name', 'category', 'platform', 'app_type', 'status', 'download_count', 'is_featured']
    list_filter         = ['status', 'platform', 'app_type', 'is_featured']
    search_fields       = ['name', 'description', 'tags']
    readonly_fields     = ['download_count', 'rating_avg', 'review_count', 'created_at', 'updated_at']


@admin.register(AppDownload)
class AppDownloadAdmin(admin.ModelAdmin):
    list_display    = ['user', 'app', 'downloaded_at']
    readonly_fields = ['downloaded_at']


@admin.register(AppReview)
class AppReviewAdmin(admin.ModelAdmin):
    list_display = ['user', 'app', 'rating', 'created_at']
