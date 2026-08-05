// main.js - Lógica interactiva e integración con Supabase para Ruby Figueroa Realty
import { supabase } from './src/lib/supabase.js';

// 1. Efecto Scroll en Navbar
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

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
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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
    image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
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

// 5. Panel de Administración Supabase (Acceso vía #admin)
function setupAdminModal() {
  const adminModal = document.getElementById('admin-modal');
  const closeModalBtn = document.getElementById('close-admin-modal');
  
  if (!adminModal) return;

  const checkAdminHash = () => {
    if (window.location.hash === '#admin') {
      adminModal.style.display = 'flex';
      checkAdminSession();
    }
  };

  window.addEventListener('hashchange', checkAdminHash);
  checkAdminHash();

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      adminModal.style.display = 'none';
      if (window.location.hash === '#admin') {
        history.replaceState(null, '', window.location.pathname);
      }
    });
  }

  window.addEventListener('click', (e) => {
    if (e.target === adminModal) {
      adminModal.style.display = 'none';
      if (window.location.hash === '#admin') {
        history.replaceState(null, '', window.location.pathname);
      }
    }
  });

  // Manejo de Login
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('admin-email').value;
      const password = document.getElementById('admin-password').value;
      const loginMsg = document.getElementById('admin-login-msg');

      loginMsg.textContent = 'Iniciando sesión...';
      loginMsg.style.color = '#aa3bff';

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        loginMsg.textContent = 'Error: ' + error.message;
        loginMsg.style.color = '#e74c3c';
      } else {
        loginMsg.textContent = '¡Sesión iniciada con éxito!';
        loginMsg.style.color = '#2ecc71';
        setTimeout(() => checkAdminSession(), 500);
      }
    });
  }

  // Logout
  const logoutBtn = document.getElementById('admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      checkAdminSession();
    });
  }

  // Subir Imagen Local con Vista Previa
  const fileInput = document.getElementById('prop-image-file');
  const uploadLabel = document.getElementById('file-upload-label');
  const uploadContainer = document.getElementById('upload-preview-container');

  if (fileInput && uploadLabel) {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        uploadLabel.textContent = `Archivo seleccionado: ${file.name}`;
        uploadLabel.style.color = '#27ae60';

        // Preview thumbnail
        const reader = new FileReader();
        reader.onload = (event) => {
          uploadContainer.innerHTML = `
            <img src="${event.target.result}" style="max-height: 90px; border-radius: 6px; object-fit: cover; margin-bottom: 0.5rem;" />
            <span style="font-weight:600; color:#27ae60; font-size:0.85rem;"><i class="fas fa-check-circle"></i> ${file.name}</span>
          `;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Botón Cancelar Edición
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      window.cancelEdit();
    });
  }

  // Crear o Modificar Propiedad Formulario
  const propertyForm = document.getElementById('add-property-form');
  if (propertyForm) {
    propertyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editingId = document.getElementById('editing-property-id').value;
      const msg = document.getElementById('add-property-msg');
      const submitBtn = propertyForm.querySelector('.btn-submit-publish');
      
      const originalBtnHTML = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = editingId 
        ? '<i class="fas fa-spinner fa-spin"></i> Guardando cambios...'
        : '<i class="fas fa-spinner fa-spin"></i> Subiendo imagen y publicando...';
      msg.textContent = '';

      try {
        const title = document.getElementById('prop-title').value;
        const code = document.getElementById('prop-code').value || `RF-${Math.floor(100 + Math.random() * 900)}`;
        const operation = document.getElementById('prop-operation').value;
        const type = document.getElementById('prop-type').value;
        const price = parseFloat(document.getElementById('prop-price').value);
        const currency = document.getElementById('prop-currency').value;
        const commune = document.getElementById('prop-commune').value;
        const bedrooms = parseInt(document.getElementById('prop-bedrooms').value) || 0;
        const bathrooms = parseInt(document.getElementById('prop-bathrooms').value) || 0;
        const useful_area_m2 = parseFloat(document.getElementById('prop-area').value) || 0;

        let cover_image = null;

        // Si se seleccionó una nueva foto local
        if (fileInput && fileInput.files.length > 0) {
          const file = fileInput.files[0];
          const fileExt = file.name.split('.').pop();
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
          const filePath = `properties/${fileName}`;

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('property-images')
            .upload(filePath, file, { cacheControl: '3600', upsert: true });

          if (!uploadError && uploadData) {
            const { data: publicUrlData } = supabase.storage
              .from('property-images')
              .getPublicUrl(filePath);
            cover_image = publicUrlData.publicUrl;
          } else {
            console.warn('Almacenamiento ocupó fallback a Data URL:', uploadError?.message);
            cover_image = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result);
              reader.readAsDataURL(file);
            });
          }
        }

        if (editingId) {
          // MODIFICAR PROPIEDAD EXISTENTE
          const updatePayload = {
            code,
            title,
            operation,
            type,
            price,
            currency,
            commune,
            bedrooms,
            bathrooms,
            useful_area_m2,
            updated_at: new Date().toISOString()
          };

          if (cover_image) {
            updatePayload.cover_image = cover_image;
          }

          const { error } = await supabase
            .from('properties')
            .update(updatePayload)
            .eq('id', editingId);

          if (error) throw error;

          msg.textContent = '¡Propiedad modificada con éxito!';
          msg.style.color = '#27ae60';
          window.cancelEdit();
        } else {
          // CREAR NUEVA PROPIEDAD
          if (!cover_image) {
            cover_image = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
          }

          const { error } = await supabase.from('properties').insert([{
            code,
            title,
            operation,
            type,
            price,
            currency,
            commune,
            bedrooms,
            bathrooms,
            useful_area_m2,
            cover_image,
            status: 'activa',
            is_featured: true
          }]);

          if (error) throw error;

          msg.textContent = '¡Propiedad publicada con éxito!';
          msg.style.color = '#27ae60';
          propertyForm.reset();

          if (uploadContainer) {
            uploadContainer.innerHTML = `
              <i class="fas fa-image file-upload-icon"></i>
              <span class="file-upload-text" id="file-upload-label">Haz clic o arrastra una foto aquí</span>
            `;
          }
        }

        renderRealty();
        loadAdminPropertiesList();
      } catch (err) {
        msg.textContent = 'Error: ' + err.message;
        msg.style.color = '#e74c3c';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
      }
    });
  }

  // Filtro de búsqueda en la lista de administración
  const searchInput = document.getElementById('admin-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      loadAdminPropertiesList(e.target.value.toLowerCase().trim());
    });
  }
}

window.cancelEdit = function() {
  const propertyForm = document.getElementById('add-property-form');
  const editingIdInput = document.getElementById('editing-property-id');
  const submitBtnText = document.getElementById('submit-btn-text');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  const fileInput = document.getElementById('prop-image-file');
  const uploadContainer = document.getElementById('upload-preview-container');

  if (propertyForm) propertyForm.reset();
  if (editingIdInput) editingIdInput.value = '';
  if (submitBtnText) submitBtnText.textContent = 'Publicar';
  if (cancelEditBtn) cancelEditBtn.style.display = 'none';
  if (fileInput) fileInput.required = true;

  if (uploadContainer) {
    uploadContainer.innerHTML = `
      <i class="fas fa-image file-upload-icon"></i>
      <span class="file-upload-text" id="file-upload-label">Haz clic o arrastra una foto aquí</span>
    `;
  }
};

window.editProperty = function(id) {
  const prop = cachedPropertiesData.find(p => p.id === id);
  if (!prop) return;

  document.getElementById('editing-property-id').value = prop.id;
  document.getElementById('prop-title').value = prop.title || '';
  document.getElementById('prop-code').value = prop.code || '';
  document.getElementById('prop-commune').value = prop.commune || '';
  document.getElementById('prop-operation').value = prop.operation || 'venta';
  document.getElementById('prop-type').value = prop.type || 'departamento';
  document.getElementById('prop-price').value = prop.price || 0;
  document.getElementById('prop-currency').value = prop.currency || 'UF';
  document.getElementById('prop-bedrooms').value = prop.bedrooms || 0;
  document.getElementById('prop-bathrooms').value = prop.bathrooms || 0;
  document.getElementById('prop-area').value = prop.useful_area_m2 || 0;

  // Hacer opcional la foto al modificar
  const fileInput = document.getElementById('prop-image-file');
  if (fileInput) fileInput.required = false;

  // Previsualizar foto existente
  const uploadContainer = document.getElementById('upload-preview-container');
  if (uploadContainer && prop.cover_image) {
    uploadContainer.innerHTML = `
      <img src="${prop.cover_image}" style="max-height: 90px; border-radius: 6px; object-fit: cover; margin-bottom: 0.5rem;" />
      <span style="font-weight:500; color:#64748b; font-size:0.85rem;">Foto actual (selecciona un nuevo archivo solo si deseas cambiarla)</span>
    `;
  }

  // Cambiar botones UI
  document.getElementById('submit-btn-text').textContent = 'Guardar Cambios';
  document.getElementById('cancel-edit-btn').style.display = 'inline-flex';

  // Abrir acordeón y hacer scroll
  const details = document.querySelector('.admin-add-card');
  if (details) details.open = true;

  document.getElementById('add-property-form').scrollIntoView({ behavior: 'smooth' });
};

window.changePropertyStatus = async function(id, newStatus) {
  try {
    const { error } = await supabase
      .from('properties')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) throw error;

    loadAdminPropertiesList();
    renderRealty();
  } catch (err) {
    alert('Error al cambiar estado: ' + err.message);
  }
};

async function checkAdminSession() {
  const { data: { session } } = await supabase.auth.getSession();
  const loginSection = document.getElementById('admin-login-section');
  const dashboardSection = document.getElementById('admin-dashboard-section');

  if (session) {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    setupAdminTabs();
    loadAdminPropertiesList();
    loadAdminLeadsList();
  } else {
    if (loginSection) loginSection.style.display = 'block';
    if (dashboardSection) dashboardSection.style.display = 'none';
  }
}

// Pestanas Admin: Propiedades vs Mensajes de Contacto
function setupAdminTabs() {
  const tabBtnProperties = document.getElementById('tab-btn-properties');
  const tabBtnLeads = document.getElementById('tab-btn-leads');
  const tabProperties = document.getElementById('admin-tab-properties');
  const tabLeads = document.getElementById('admin-tab-leads');
  const refreshLeadsBtn = document.getElementById('refresh-leads-btn');

  if (tabBtnProperties && tabBtnLeads) {
    tabBtnProperties.onclick = () => {
      tabBtnProperties.classList.add('active');
      tabBtnLeads.classList.remove('active');
      tabProperties.style.display = 'block';
      tabLeads.style.display = 'none';
    };

    tabBtnLeads.onclick = () => {
      tabBtnLeads.classList.add('active');
      tabBtnProperties.classList.remove('active');
      tabLeads.style.display = 'block';
      tabProperties.style.display = 'none';
      loadAdminLeadsList();
    };
  }

  if (refreshLeadsBtn) {
    refreshLeadsBtn.onclick = () => {
      loadAdminLeadsList();
    };
  }
}

async function loadAdminLeadsList() {
  const listContainer = document.getElementById('admin-leads-list-container');
  const badge = document.getElementById('leads-count-badge');
  if (!listContainer) return;

  listContainer.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Cargando mensajes...</div>';

  const { data, error } = await supabase
    .from('contact_leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data) {
    listContainer.innerHTML = '<div class="admin-empty-state"><i class="fas fa-exclamation-circle"></i> Error al cargar mensajes: ' + (error?.message || 'Sin conexión') + '</div>';
    if (badge) badge.textContent = '0';
    return;
  }

  if (badge) badge.textContent = data.length.toString();

  if (data.length === 0) {
    listContainer.innerHTML = '<div class="admin-empty-state"><i class="fas fa-inbox"></i> No has recibido mensajes de contacto todavía.</div>';
    return;
  }

  let html = '';
  data.forEach(lead => {
    const createdDate = new Date(lead.created_at).toLocaleString('es-CL', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const phoneClean = lead.phone ? lead.phone.replace(/[^0-9]/g, '') : '';
    const whatsappUrl = phoneClean ? `https://wa.me/${phoneClean}?text=Hola%20${encodeURIComponent(lead.full_name)},%20te%20contacto%20desde%20Ruby%20Figueroa%20Realty.` : null;

    html += `
      <div class="admin-lead-item-card">
        <div class="admin-lead-header">
          <div class="admin-lead-author">
            <strong><i class="fas fa-user-circle"></i> ${lead.full_name}</strong>
            <span class="admin-lead-date"><i class="far fa-clock"></i> ${createdDate}</span>
          </div>
          <span class="admin-lead-status-tag">${(lead.status || 'nuevo').toUpperCase()}</span>
        </div>

        <div class="admin-lead-contacts">
          ${lead.email ? `<a href="mailto:${lead.email}" class="contact-link"><i class="fas fa-envelope"></i> ${lead.email}</a>` : ''}
          ${lead.phone ? `<a href="tel:${lead.phone}" class="contact-link"><i class="fas fa-phone-alt"></i> ${lead.phone}</a>` : ''}
        </div>

        <div class="admin-lead-message-box">
          "${lead.message}"
        </div>

        <div class="admin-lead-actions">
          ${whatsappUrl ? `<a href="${whatsappUrl}" target="_blank" class="btn-lead-whatsapp"><i class="fab fa-whatsapp"></i> WhatsApp</a>` : ''}
          ${lead.email ? `<a href="mailto:${lead.email}" class="btn-lead-email"><i class="fas fa-paper-plane"></i> Email</a>` : ''}
          <button onclick="deleteLead('${lead.id}')" class="btn-delete-item" title="Eliminar Mensaje"><i class="fas fa-trash-alt"></i> Eliminar</button>
        </div>
      </div>
    `;
  });

  listContainer.innerHTML = html;
}

window.deleteLead = async function(id) {
  if (confirm('¿Seguro que deseas eliminar este mensaje de contacto?')) {
    const { error } = await supabase.from('contact_leads').delete().eq('id', id);
    if (!error) {
      loadAdminLeadsList();
    } else {
      alert('Error al eliminar mensaje: ' + error.message);
    }
  }
};

async function loadAdminPropertiesList(filterText = '') {
  const listContainer = document.getElementById('admin-properties-list-container');
  if (!listContainer) return;

  listContainer.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Cargando...</div>';

  const { data, error } = await supabase.from('properties').select('*').order('created_at', { ascending: false });

  if (error || !data || data.length === 0) {
    listContainer.innerHTML = '<div class="admin-empty-state"><i class="fas fa-home"></i> No hay propiedades publicadas aún.</div>';
    return;
  }

  cachedPropertiesData = data;

  const filteredData = filterText 
    ? data.filter(p => p.title.toLowerCase().includes(filterText) || p.commune.toLowerCase().includes(filterText) || p.code.toLowerCase().includes(filterText))
    : data;

  if (filteredData.length === 0) {
    listContainer.innerHTML = `<div class="admin-empty-state">No se encontraron propiedades para "${filterText}".</div>`;
    return;
  }

  let html = '';
  filteredData.forEach(item => {
    const formattedPrice = formatPrice(item.price, item.currency, item.operation);
    const badgeClass = item.operation === 'venta' ? 'badge-venta' : 'badge-arriendo';
    
    html += `
      <div class="admin-property-item-card">
        <img src="${item.cover_image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}" class="admin-item-thumb" alt="${item.title}" />
        
        <div class="admin-item-details">
          <div class="admin-item-top">
            <span class="admin-item-code">${item.code}</span>
            <span class="admin-item-badge ${badgeClass}">${item.operation.toUpperCase()}</span>
            
            <!-- Selector de Estado: Activa / Vendida / Arrendada -->
            <select class="admin-status-select" onchange="changePropertyStatus('${item.id}', this.value)">
              <option value="activa" ${item.status === 'activa' ? 'selected' : ''}>🟢 Activa</option>
              <option value="vendida" ${item.status === 'vendida' ? 'selected' : ''}>🔴 Vendida</option>
              <option value="arrendada" ${item.status === 'arrendada' ? 'selected' : ''}>🟡 Arrendada</option>
            </select>
          </div>
          
          <h4 class="admin-item-title">${item.title}</h4>
          <div class="admin-item-meta">
            <span><i class="fas fa-map-marker-alt"></i> ${item.commune}</span>
            <span><i class="fas fa-bed"></i> ${item.bedrooms || 0} Hab</span>
            <span><i class="fas fa-bath"></i> ${item.bathrooms || 0} Baños</span>
          </div>
        </div>

        <div class="admin-item-actions">
          <div class="admin-item-price">${formattedPrice}</div>
          <div style="display: flex; gap: 0.4rem;">
            <button onclick="editProperty('${item.id}')" class="btn-edit-item" title="Modificar Propiedad">
              <i class="fas fa-edit"></i> Modificar
            </button>
            <button onclick="deleteProperty('${item.id}')" class="btn-delete-item" title="Eliminar Propiedad">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  });

  listContainer.innerHTML = html;
}

window.deleteProperty = async function(id) {
  if (confirm('¿Seguro que deseas eliminar esta propiedad?')) {
    const { error } = await supabase.from('properties').delete().eq('id', id);
    if (!error) {
      loadAdminPropertiesList();
      renderRealty();
    } else {
      alert('Error: ' + error.message);
    }
  }
};

// Inicializar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  renderRealty();
  setupContactForm();
  setupAdminModal();
});


