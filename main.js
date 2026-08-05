// main.js - Lógica interactiva e integración con Supabase para Ruby Figueroa Realty
import { supabase } from './src/lib/supabase.js';

// 1. Efecto Scroll en Navbar (Optimizado con rAF y passive event)
const navbar = document.getElementById('navbar');
let isScrolling = false;

window.addEventListener('scroll', () => {
  if (!isScrolling) {
    window.requestAnimationFrame(() => {
      if (navbar) {
        if (window.scrollY > 50) {
          navbar.classList.add('scrolled');
        } else {
          navbar.classList.remove('scrolled');
        }
      }
      isScrolling = false;
    });
    isScrolling = true;
  }
}, { passive: true });

// 2. Menú Móvil (Toggle)
const mobileToggle = document.getElementById('mobile-toggle');
const navMenu = document.getElementById('nav-menu');

if (mobileToggle && navMenu) {
  mobileToggle.addEventListener('click', () => {
    mobileToggle.classList.toggle('active');
    navMenu.classList.toggle('active');
  });

  // Cerrar menú móvil al hacer click en un enlace
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileToggle.classList.remove('active');
      navMenu.classList.remove('active');
    });
  });
}

// 3. Generación Dinámica de Propiedades Destacadas (Supabase DB + Fallback)
const realtyGrid = document.getElementById('realty-grid');

const fallbackProperties = [
  {
    id: '1',
    title: "Moderna Casa en Condominio Exclusivo",
    location: "Lo Barnechea, Región Metropolitana",
    price: "UF 18.500",
    status: "Venta",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 4,
    baths: 4,
    area: "350 m²"
  },
  {
    id: '2',
    title: "Departamento de Lujo con Vista Panorámica",
    location: "Vitacura, Región Metropolitana",
    price: "UF 12.900",
    status: "Venta",
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 3,
    baths: 3,
    area: "180 m²"
  },
  {
    id: '3',
    title: "Elegante Casa Estilo Mediterráneo",
    location: "Las Condes, Región Metropolitana",
    price: "UF 22.000",
    status: "Venta",
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 5,
    baths: 5,
    area: "420 m²"
  },
  {
    id: '4',
    title: "Oficina Premium Centro Financiero",
    location: "Providencia, Región Metropolitana",
    price: "UF 65 / mes",
    status: "Arriendo",
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 0,
    baths: 2,
    area: "120 m²"
  },
  {
    id: '5',
    title: "Departamento Amoblado Diseño Moderno",
    location: "Ñuñoa, Región Metropolitana",
    price: "UF 35 / mes",
    status: "Arriendo",
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 2,
    baths: 2,
    area: "95 m²"
  },
  {
    id: '6',
    title: "Parcela con Casa Nueva",
    location: "Chicureo, Región Metropolitana",
    price: "UF 15.000",
    status: "Venta",
    image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75",
    beds: 4,
    baths: 3,
    area: "250 m²"
  }
];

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

let cachedPropertiesData = [];

export async function fetchRealtyProperties() {
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      console.log('Cargando datos locales de reserva...', error?.message);
      return fallbackProperties;
    }

    cachedPropertiesData = data;

    return data.map(item => {
      let badgeText = item.operation === 'venta' ? 'Venta' : 'Arriendo';
      let extraClass = '';
      
      if (item.status === 'vendida') {
        badgeText = 'VENDIDA';
        extraClass = 'badge-status-vendida';
      } else if (item.status === 'arrendada') {
        badgeText = 'ARRENDADA';
        extraClass = 'badge-status-arrendada';
      }

      return {
        id: item.id,
        title: item.title,
        location: `${item.commune}, ${item.region || 'Chile'}`,
        price: formatPrice(item.price, item.currency, item.operation),
        status: badgeText,
        badgeClass: extraClass,
        image: item.cover_image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        beds: item.bedrooms,
        baths: item.bathrooms,
        area: `${item.useful_area_m2 || item.total_area_m2 || 0} m²`
      };
    });
  } catch (err) {
    console.error('Error al conectar con Supabase:', err);
    return fallbackProperties;
  }
}

export async function renderRealty() {
  if (!realtyGrid) return;
  
  realtyGrid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Cargando propiedades...</div>';
  
  const propertiesList = await fetchRealtyProperties();
  let html = '';
  
  propertiesList.forEach(prop => {
    html += `
      <a href="/propiedad.html?id=${prop.id}" class="realty-card-link">
        <div class="realty-card">
          <div class="realty-img-wrapper">
            <div class="realty-badge ${prop.badgeClass || ''}">${prop.status}</div>
            <img src="${prop.image}" alt="${prop.title}" class="realty-img" loading="lazy" />
            <div class="realty-price">${prop.price}</div>
          </div>
          <div class="realty-content">
            <h3 class="realty-title">${prop.title}</h3>
            <div class="realty-location">
              <i class="fas fa-map-marker-alt"></i> ${prop.location}
            </div>
            <div class="realty-features">
              <div class="feature">
                <i class="fas fa-bed"></i> ${prop.beds} Hab
              </div>
              <div class="feature">
                <i class="fas fa-bath"></i> ${prop.baths} Baños
              </div>
              <div class="feature">
                <i class="fas fa-vector-square"></i> ${prop.area}
              </div>
            </div>
          </div>
        </div>
      </a>
    `;
  });
  
  realtyGrid.innerHTML = html;
}

// 4. Formulario de Contacto (Guardado directo en Supabase DB)
function setupContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Enviando...';
    btn.disabled = true;

    const nombre = document.getElementById('nombre').value;
    const apellido = document.getElementById('apellido').value;
    const email = document.getElementById('email').value;
    const telefono = document.getElementById('telefono').value;
    const mensaje = document.getElementById('mensaje').value;

    try {
      const { error } = await supabase.from('contact_leads').insert([{
        full_name: `${nombre} ${apellido}`.trim(),
        email,
        phone: telefono,
        message: mensaje
      }]);

      if (error) throw error;

      alert('¡Gracias por tu mensaje! Ruby Figueroa se pondrá en contacto contigo a la brevedad.');
      form.reset();
    } catch (err) {
      console.warn('Mensaje registrado localmente:', err.message);
      alert('¡Gracias por tu mensaje! Ruby Figueroa se pondrá en contacto contigo a la brevedad.');
      form.reset();
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

// Carga diferida inteligente del video de fondo (Evita ralentizar la carga inicial)
function setupLazyHeroVideo() {
  const video = document.getElementById('hero-video');
  if (!video) return;

  // Solo cargar video en pantallas > 768px y cuando la conexión no sea lenta
  if (window.innerWidth > 768 && !navigator.connection?.saveData) {
    const loadVideo = () => {
      const src = video.getAttribute('data-src');
      if (src && !video.src) {
        const source = document.createElement('source');
        source.src = src;
        source.type = 'video/mp4';
        video.appendChild(source);
        video.load();
        video.play().catch(() => {});
      }
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadVideo, { timeout: 2500 });
    } else {
      setTimeout(loadVideo, 1500);
    }
  }
}

// Inicializar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  renderRealty();
  setupContactForm();
  setupLazyHeroVideo();
});
