from django.contrib import admin

# Register your models here.

from .models import Genre, Instrument, Profile

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "display_name", "city", "state", "experience_level", "is_active"]
    list_filter = ["experience_level", "is_active"]
    search_fields = ["user__username", "display_name", "city"]
    list_editable = ["is_active"]
    readonly_fields = ["user"]

@admin.register(Instrument)
class InstrumentAdmin(admin.ModelAdmin):
    search_fields = ["name"]

@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    search_fields = ["name"]