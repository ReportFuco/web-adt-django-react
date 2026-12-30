from django.contrib import admin

from .models import RegistroIA


@admin.register(RegistroIA)
class RegistroIAAdmin(admin.ModelAdmin):
    list_display = ['creado', 'usuario', 'accion', 'titulo']
    list_filter = ['accion', 'usuario']
    search_fields = ['titulo']

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
