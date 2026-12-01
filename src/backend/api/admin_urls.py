from django.urls import path
from .admin_views import admin_list_profiles, admin_toggle_profile, admin_delete_user

urlpatterns = [
    path("profiles/", admin_list_profiles),
    path("profiles/<int:user_id>/toggle/", admin_toggle_profile),
    path("users/<int:user_id>/", admin_delete_user),
]