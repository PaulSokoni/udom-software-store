from django.urls import path
from . import views

urlpatterns = [
    # ── Fixed paths must come BEFORE <str:project_id>/ ──────────────────────
    path('',                                        views.ProjectListView.as_view(),          name='project-list'),
    path('stats/',                                  views.PublicStatsView.as_view(),           name='public-stats'),
    path('categories/',                             views.CategoryListView.as_view(),          name='category-list'),

    # Source code access requests
    path('access-requests/',                        views.AccessRequestListView.as_view(),     name='access-request-list'),
    path('access-requests/<uuid:pk>/review/',       views.AccessRequestReviewView.as_view(),   name='access-request-review'),
    path('my-access-requests/',                     views.MySourceAccessView.as_view(),        name='my-access-requests'),

    # Subscriptions
    path('subscriptions/',                          views.SubscriptionListView.as_view(),      name='subscription-list'),
    path('subscriptions/mine/',                     views.MySubscriptionView.as_view(),        name='my-subscription'),
    path('subscriptions/request/',                  views.SubscriptionRequestView.as_view(),   name='subscription-request'),
    path('subscriptions/<uuid:pk>/approve/',        views.SubscriptionApproveView.as_view(),   name='subscription-approve'),

    # Payments
    path('payments/initiate/',                      views.PaymentInitiateView.as_view(),       name='payment-initiate'),
    path('payments/callback/',                      views.PaymentCallbackView.as_view(),       name='payment-callback'),
    path('payments/mine/',                          views.MyPaymentsView.as_view(),            name='my-payments'),
    path('payments/<str:reference>/status/',        views.PaymentStatusView.as_view(),         name='payment-status'),

    # ── Project-scoped paths ─────────────────────────────────────────────────
    path('<str:project_id>/',                       views.ProjectDetailView.as_view(),         name='project-detail'),
    path('<str:project_id>/review/',                views.ProjectApproveView.as_view(),        name='project-review'),
    path('<str:project_id>/files/',                 views.ProjectFileUploadView.as_view(),     name='project-files'),
    path('<str:project_id>/files/<uuid:file_id>/',  views.ProjectFileDownloadView.as_view(),   name='project-file-download'),
    path('<str:project_id>/request-source-access/', views.SourceCodeAccessRequestView.as_view(), name='request-source-access'),
]
