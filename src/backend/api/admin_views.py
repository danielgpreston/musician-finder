from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import get_user_model
from .models import Profile
from .serializers import AdminProfileSerializer
from .permissions import IsStaffUser

User = get_user_model()

@api_view(["GET"])
@permission_classes([IsStaffUser])
def admin_list_profiles(request):
    profiles = Profile.objects.select_related("user").all()
    return Response(AdminProfileSerializer(profiles, many=True).data)

@api_view(["PATCH"])
@permission_classes([IsStaffUser])
def admin_toggle_profile(request, user_id):
    profile = Profile.objects.filter(user_id=user_id).first()

    if not profile:
        return Response(
            {"error": "Not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    profile.is_active = not profile.is_active
    profile.save()

    return Response({"is_active": profile.is_active})
@api_view(["DELETE"])
@permission_classes([IsStaffUser])
def admin_delete_user(request, user_id):
    user = User.objects.filter(pk=user_id).first()
    if not user:
        return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    if user.pk == request.user.pk:
        return Response(
            {"error": "You cannot delete your own account."},
            status=status.HTTP_403_FORBIDDEN
        )

    user.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)