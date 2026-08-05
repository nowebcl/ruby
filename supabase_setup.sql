-- ========================================================
-- SCRIPT DE CONFIGURACIÓN COMPLETA PARA SUPABASE
-- Proyecto: Ruby Figueroa Realty (Chile)
-- ========================================================

-- 1. CREACIÓN DE TIPOS Y ENUMS
CREATE TYPE property_operation AS ENUM ('venta', 'arriendo', 'arriendo_temporal', 'opcion_compra');
CREATE TYPE property_type AS ENUM ('casa', 'departamento', 'oficina', 'local', 'terreno', 'bodega', 'estacionamiento', 'industrial');
CREATE TYPE currency_type AS ENUM ('UF', 'CLP', 'USD');
CREATE TYPE property_status AS ENUM ('borrador', 'activa', 'reservada', 'vendida', 'arrendada');

-- 2. TABLA PRINCIPAL DE PROPIEDADES (ESTÁNDARES DE CHILE)
CREATE TABLE IF NOT EXISTS public.properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    operation property_operation NOT NULL DEFAULT 'venta',
    type property_type NOT NULL DEFAULT 'departamento',
    
    -- Precios y Valores en Chile
    price NUMERIC(12, 2) NOT NULL,
    currency currency_type NOT NULL DEFAULT 'UF',
    common_expenses_clp NUMERIC(10, 2) DEFAULT 0,  -- Gastos Comunes en CLP
    contributions_clp NUMERIC(10, 2) DEFAULT 0,     -- Contribuciones en CLP
    
    -- Ubicación Chile
    region VARCHAR(100) NOT NULL DEFAULT 'Región Metropolitana',
    commune VARCHAR(100) NOT NULL,                 -- Comuna (Las Condes, Vitacura, etc.)
    address VARCHAR(255),
    show_exact_address BOOLEAN DEFAULT false,
    
    -- Superficies y Distribución
    bedrooms INT DEFAULT 0,
    bathrooms INT DEFAULT 0,
    parking_spaces INT DEFAULT 0,
    storage_units INT DEFAULT 0,
    useful_area_m2 NUMERIC(8, 2) DEFAULT 0,        -- m² Útiles
    total_area_m2 NUMERIC(8, 2) DEFAULT 0,         -- m² Totales / Terreno
    orientation VARCHAR(50),                       -- Norte, Sur, Oriente, Poniente, Nororiente, etc.
    floor_number INT,
    year_built INT,
    
    -- Comodidades
    has_swimming_pool BOOLEAN DEFAULT false,
    has_quincho BOOLEAN DEFAULT false,
    has_security_24_7 BOOLEAN DEFAULT false,
    pets_allowed BOOLEAN DEFAULT false,
    
    -- Estado
    status property_status NOT NULL DEFAULT 'activa',
    is_featured BOOLEAN DEFAULT false,
    cover_image TEXT,
    
    -- Auditoría
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABLA DE IMÁGENES DE PROPIEDADES
CREATE TABLE IF NOT EXISTS public.property_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    is_cover BOOLEAN DEFAULT false,
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABLA DE LEADS / MENSAJES DE CONTACTO
CREATE TABLE IF NOT EXISTS public.contact_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'nuevo', -- nuevo, contactado, cerrado
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_leads ENABLE ROW LEVEL SECURITY;

-- Polítas para Propiedades: Lectura pública solo de activas
CREATE POLICY "Permitir lectura pública de propiedades activas" 
ON public.properties FOR SELECT 
USING (status = 'activa');

CREATE POLICY "Permitir gestión total a usuarios autenticados" 
ON public.properties FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- Políticas para Imágenes: Lectura pública total
CREATE POLICY "Permitir lectura pública de imágenes" 
ON public.property_images FOR SELECT 
USING (true);

CREATE POLICY "Permitir gestión de imágenes a autenticados" 
ON public.property_images FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- Políticas para Mensajes de Contacto: Inserción pública
CREATE POLICY "Permitir enviar mensajes de contacto a cualquiera" 
ON public.contact_leads FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Permitir ver y gestionar mensajes solo a autenticados" 
ON public.contact_leads FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- 6. CONFIGURAR BUCKET DE IMÁGENES EN SUPABASE STORAGE
INSERT INTO storage.buckets (id, name, public) 
VALUES ('property-images', 'property-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Lectura pública de fotos de propiedades" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'property-images');

CREATE POLICY "Subida de fotos por usuarios autenticados" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'property-images');

CREATE POLICY "Eliminación de fotos por usuarios autenticados" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'property-images');

-- 7. DATOS INICIALES (SEMILLA CON PROPIEDADES REALES EN CHILE)
INSERT INTO public.properties (code, title, description, operation, type, price, currency, commune, region, bedrooms, bathrooms, parking_spaces, useful_area_m2, total_area_m2, status, is_featured, cover_image)
VALUES 
('RF-101', 'Moderna Casa en Condominio Exclusivo', 'Espectacular propiedad de diseño moderno con amplios espacios, acabados de lujo y excelente iluminación natural.', 'venta', 'casa', 18500, 'UF', 'Lo Barnechea', 'Región Metropolitana', 4, 4, 2, 350, 450, 'activa', true, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'),
('RF-102', 'Departamento de Lujo con Vista Panorámica', 'Exclusivo departamento en piso alto con vista despejada a la cordillera. Finas terminaciones.', 'venta', 'departamento', 12900, 'UF', 'Vitacura', 'Región Metropolitana', 3, 3, 2, 180, 210, 'activa', true, 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'),
('RF-103', 'Elegante Casa Estilo Mediterráneo', 'Propiedad de arquitectura mediterránea con gran jardín, piscina y quincho equipado.', 'venta', 'casa', 22000, 'UF', 'Las Condes', 'Región Metropolitana', 5, 5, 3, 420, 600, 'activa', true, 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'),
('RF-104', 'Oficina Premium Centro Financiero', 'Oficina habilitada de alto nivel en pleno barrio El Golf con estacionamientos subterráneos.', 'arriendo', 'oficina', 65, 'UF', 'Providencia', 'Región Metropolitana', 0, 2, 1, 120, 120, 'activa', true, 'https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'),
('RF-105', 'Departamento Amoblado Diseño Moderno', 'Departamento completamente amoblado y equipado a pasos del metro. Excelente conectividad.', 'arriendo', 'departamento', 35, 'UF', 'Ñuñoa', 'Región Metropolitana', 2, 2, 1, 95, 105, 'activa', true, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'),
('RF-106', 'Parcela con Casa Nueva', 'Hermosa parcela con casa recién construida, amplio terreno y entorno natural tranquilo.', 'venta', 'casa', 15000, 'UF', 'Chicureo', 'Región Metropolitana', 4, 3, 4, 250, 5000, 'activa', true, 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80');
