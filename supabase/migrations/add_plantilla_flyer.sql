-- Migración: Soporte de plantilla de Flyer personalizada por sorteo
ALTER TABLE public.sorteos
  ADD COLUMN IF NOT EXISTS plantilla_flyer TEXT NOT NULL DEFAULT 'DEFAULT';
