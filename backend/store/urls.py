from django.urls import path
from . import views

urlpatterns = [
    path('',                             views.StoreAppListView.as_view(),        name='store-app-list'),
    path('stats/',                       views.StoreStatsView.as_view(),          name='store-stats'),
    path('categories/',                  views.StoreCategoryListView.as_view(),   name='store-categories'),
    path('<slug:slug>/',                 views.StoreAppDetailView.as_view(),      name='store-app-detail'),
    path('<slug:slug>/review/',          views.StoreAppReviewStatusView.as_view(),name='store-app-review'),
    path('<slug:slug>/download/',        views.AppDownloadView.as_view(),         name='store-app-download'),
    path('<slug:slug>/reviews/',         views.AppReviewListView.as_view(),       name='store-app-reviews'),
]
