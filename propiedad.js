// propiedad.js - Lógica interactiva y galería slider para la página de propiedad individual
import { supabase } from './src/lib/supabase.js';

function formatPrice(price, currency, operation) {
  let formatted = '';
  if (currency === 'UF') {
    formatted = `UF ${Number(price).toLocaleString('es-CL')}`;
  } else if (currency === 'CLP') {
    formatted = `$ ${Number(price).toLocaleString('es-CL')}`;
  } else {
    formatted = `USD ${Number(price).toLocaleString('en-US')}`;
  }

  if (operation === 'arriendo' || operation === 'arriendo_temporal') {
    formatted += ' / mes';
  }
  return formatted;
}

async function loadPropertyDetail() {
  const container = document.getElementById('propiedad-content-container');
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const propertyId = urlParams.get('id');

  if (!propertyId) {
    container.innerHTML = `
      <div class="propiedad-error-box">
        <i class="fas fa-exclamation-triangle fa-3x" style="color: #e74c3c;"></i>
        <h2>Propiedad no especificada</h2>
        <p>No se encontró el identificador de la propiedad en la URL.</p>
        <a href="/#propiedades" class="btn btn-primary" style="margin-top: 1rem;">Volver a Propiedades</a>
      </div>
    `;
    return;
  }

  try {
    // 1. Obtener la propiedad desde Supabase
    const { data: prop, error } = await supabase
      .from('properties')
      .select('*')
      .eq('id', propertyId)
      .single();

    if (error || !prop) {
      container.innerHTML = `
        <div class="propiedad-error-box">
          <i class="fas fa-search fa-3x" style="color: #cbd5e1;"></i>
          <h2>Propiedad no encontrada</h2>
          <p>La propiedad solicitada no existe o ha sido despublicada.</p>
          <a href="/#propiedades" class="btn btn-primary" style="margin-top: 1rem;">Ver todas las propiedades</a>
        </div>
      `;
      return;
    }

    // 2. Obtener la galería de imágenes adicionales
    const { data: galleryImages } = await supabase
      .from('property_images')
      .select('*')
      .eq('property_id', propertyId)
      .order('display_order', { ascending: true });

    // Construir arreglo completo de imágenes (Portada + Galería)
    const allImages = [];
    if (prop.cover_image) {
      allImages.push(prop.cover_image);
    }
    if (galleryImages && galleryImages.length > 0) {
      galleryImages.forEach(img => {
        if (img.image_url && !allImages.includes(img.image_url)) {
          allImages.push(img.image_url);
        }
      });
    }

    if (allImages.length === 0) {
      allImages.push('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80');
    }

    const formattedPrice = formatPrice(prop.price, prop.currency, prop.operation);
    const badgeText = prop.operation === 'venta' ? 'En Venta' : 'En Arriendo';
    
    let statusBadgeHTML = '';
    if (prop.status === 'vendida') {
      statusBadgeHTML = '<span class="detail-status-badge badge-status-vendida">🔴 VENDIDA</span>';
    } else if (prop.status === 'arrendada') {
      statusBadgeHTML = '<span class="detail-status-badge badge-status-arrendada">🟡 ARRENDADA</span>';
    } else {
      statusBadgeHTML = `<span class="detail-status-badge badge-activa">🟢 ${badgeText}</span>`;
    }

    const waText = encodeURIComponent(`Hola Ruby, estoy interesado/a en la propiedad: "${prop.title}" (Ref: ${prop.code || 'N/A'}). ¿Me podrías brindar más información?`);
    const waUrl = `https://wa.me/56998475174?text=${waText}`;

    // Configurar botón sticky móvil
    const mobileStickyBtn = document.getElementById('mobile-wa-btn');
    const mobileStickyBar = document.getElementById('mobile-sticky-bar');
    if (mobileStickyBtn && mobileStickyBar) {
      mobileStickyBtn.href = waUrl;
      mobileStickyBar.style.display = 'block';
    }

    // 3. Renderizar la página completa
    container.innerHTML = `
      <div class="propiedad-detail-grid">
        <!-- Columna Izquierda: Galería Slider -->
        <div class="propiedad-gallery-section">
          <!-- Vista Principal de la Imagen -->
          <div class="main-image-viewer-container">
            <img id="main-gallery-img" src="${allImages[0]}" alt="${prop.title}" class="main-gallery-img" />
            
            ${allImages.length > 1 ? `
              <button id="prev-img-btn" class="gallery-nav-btn prev-btn" aria-label="Anterior"><i class="fas fa-chevron-left"></i></button>
              <button id="next-img-btn" class="gallery-nav-btn next-btn" aria-label="Siguiente"><i class="fas fa-chevron-right"></i></button>
              <span id="gallery-counter-badge" class="gallery-counter-badge">1 / ${allImages.length}</span>
            ` : ''}
          </div>

          <!-- Galería Slider de Miniaturas (Abajo de la principal) -->
          ${allImages.length > 1 ? `
            <div class="gallery-thumbnails-wrapper">
              <div class="gallery-thumbnails-track" id="gallery-thumbs-track">
                ${allImages.map((imgUrl, index) => `
                  <div class="gallery-thumb-item ${index === 0 ? 'active' : ''}" data-index="${index}">
                    <img src="${imgUrl}" alt="Miniatura ${index + 1}" loading="lazy" />
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Columna Derecha: Información Detallada -->
        <div class="propiedad-info-section">
          <div class="propiedad-header-info">
            <div class="propiedad-meta-badges">
              <span class="propiedad-code-tag"><i class="fas fa-hashtag"></i> Ref: ${prop.code || 'RF-00'}</span>
              ${statusBadgeHTML}
            </div>
            <h1 class="propiedad-detail-title">${prop.title}</h1>
            <p class="propiedad-location-text"><i class="fas fa-map-marker-alt"></i> ${prop.commune}, ${prop.region || 'Región Metropolitana, Chile'}</p>
            <div class="propiedad-price-tag">${formattedPrice}</div>
          </div>

          <!-- Especificaciones Clave -->
          <div class="propiedad-specs-box">
            <div class="spec-card">
              <i class="fas fa-bed"></i>
              <div class="spec-data">
                <strong>${prop.bedrooms || 0}</strong>
                <span>Dormitorios</span>
              </div>
            </div>
            
            <div class="spec-card">
              <i class="fas fa-bath"></i>
              <div class="spec-data">
                <strong>${prop.bathrooms || 0}</strong>
                <span>Baños</span>
              </div>
            </div>

            <div class="spec-card">
              <i class="fas fa-vector-square"></i>
              <div class="spec-data">
                <strong>${prop.useful_area_m2 || prop.total_area_m2 || 0} m²</strong>
                <span>Superficie Útil</span>
              </div>
            </div>

            <div class="spec-card">
              <i class="fas fa-building"></i>
              <div class="spec-data">
                <strong>${(prop.type || 'Inmueble').toUpperCase()}</strong>
                <span>Tipo Propiedad</span>
              </div>
            </div>
          </div>

          <!-- Descripción -->
          <div class="propiedad-description-box">
            <h3><i class="fas fa-align-left"></i> Descripción de la Propiedad</h3>
            <p>${prop.description || 'Excelente propiedad ubicada en un sector consolidado y de alta plusvalía. Cuenta con excelentes finaciones, conectividad cercana a servicios, comercios, colegios y transporte.'}</p>
          </div>

          <!-- Botón de Contacto por WhatsApp -->
          <div class="propiedad-action-box">
            <a href="${waUrl}" target="_blank" class="btn btn-whatsapp-action">
              <i class="fab fa-whatsapp"></i> Consultar por esta Propiedad
            </a>
          </div>

          <!-- Tarjeta del Agente -->
          <div class="propiedad-agent-card">
            <img src="/perfil.webp" alt="Ruby Figueroa" class="agent-avatar" />
            <div class="agent-info">
              <h4>Ruby Figueroa</h4>
              <span>Agente Inmobiliario</span>
              <p><i class="fas fa-phone-alt"></i> +56 9 9847 5174</p>
            </div>
          </div>
        </div>
      </div>
    `;

    // 4. Inicializar Lógica del Slider de la Galería
    if (allImages.length > 1) {
      setupGallerySlider(allImages);
    }

  } catch (err) {
    console.error('Error al cargar detalle de propiedad:', err);
    container.innerHTML = `
      <div class="propiedad-error-box">
        <i class="fas fa-exclamation-circle fa-3x" style="color: #e74c3c;"></i>
        <h2>Error al cargar la propiedad</h2>
        <p>${err.message}</p>
      </div>
    `;
  }
}

// Lógica de navegación e interacción del Slider
function setupGallerySlider(images) {
  let currentIndex = 0;
  const mainImg = document.getElementById('main-gallery-img');
  const counterBadge = document.getElementById('gallery-counter-badge');
  const prevBtn = document.getElementById('prev-img-btn');
  const nextBtn = document.getElementById('next-img-btn');
  const thumbItems = document.querySelectorAll('.gallery-thumb-item');

  function updateSlide(newIndex) {
    if (newIndex < 0) newIndex = images.length - 1;
    if (newIndex >= images.length) newIndex = 0;
    
    currentIndex = newIndex;

    // Transición suave
    if (mainImg) {
      mainImg.style.opacity = '0.4';
      setTimeout(() => {
        mainImg.src = images[currentIndex];
        mainImg.style.opacity = '1';
      }, 150);
    }

    if (counterBadge) {
      counterBadge.textContent = `${currentIndex + 1} / ${images.length}`;
    }

    // Actualizar miniaturas activas
    thumbItems.forEach((thumb, idx) => {
      if (idx === currentIndex) {
        thumb.classList.add('active');
        thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      } else {
        thumb.classList.remove('active');
      }
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => updateSlide(currentIndex - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => updateSlide(currentIndex + 1));
  }

  thumbItems.forEach(thumb => {
    thumb.addEventListener('click', () => {
      const idx = parseInt(thumb.getAttribute('data-index'));
      updateSlide(idx);
    });
  });

  // Soporte Touch Swipe en dispositivos móviles
  const mainContainer = document.querySelector('.main-image-viewer-container');
  if (mainContainer) {
    let touchStartX = 0;
    let touchEndX = 0;

    mainContainer.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    mainContainer.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 40) {
        updateSlide(currentIndex + 1); // Swipe left -> siguiente
      } else if (touchEndX - touchStartX > 40) {
        updateSlide(currentIndex - 1); // Swipe right -> anterior
      }
    }, { passive: true });
  }
}

function setupMobileMenu() {
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileToggle.classList.toggle('active');
      navMenu.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileToggle.classList.remove('active');
        navMenu.classList.remove('active');
      });
    });
  }
}

// Inicializar al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  loadPropertyDetail();
  setupMobileMenu();
});
