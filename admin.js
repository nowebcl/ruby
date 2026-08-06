// admin.js - Panel de Administración dedicado para Ruby Figueroa Realty
import { supabase } from './src/lib/supabase.js';

let cachedPropertiesData = [];

// Format Prices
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

// 1. Verificación de Sesión Supabase
async function checkAdminSession() {
  const { data: { session } } = await supabase.auth.getSession();
  const loginSection = document.getElementById('admin-login-section');
  const dashboardSection = document.getElementById('admin-dashboard-section');
  const logoutBtnHeader = document.getElementById('admin-logout-btn-header');

  if (session) {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    if (logoutBtnHeader) logoutBtnHeader.style.display = 'inline-flex';
    setupAdminTabs();
    loadAdminPropertiesList();
    loadAdminLeadsList();
  } else {
    if (loginSection) loginSection.style.display = 'block';
    if (dashboardSection) dashboardSection.style.display = 'none';
    if (logoutBtnHeader) logoutBtnHeader.style.display = 'none';
  }
}

// Escuchar cambios de autenticación
supabase.auth.onAuthStateChange((_event, session) => {
  if (session) {
    checkAdminSession();
  } else {
    checkAdminSession();
  }
});

// 2. Manejo del Formulario de Login
function setupLoginForm() {
  const loginForm = document.getElementById('admin-login-form');
  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;
    const loginMsg = document.getElementById('admin-login-msg');
    const submitBtn = loginForm.querySelector('.btn-login-submit');

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Iniciando sesión...';

    loginMsg.textContent = 'Autenticando credenciales...';
    loginMsg.style.color = '#3b82f6';

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) throw error;

      loginMsg.textContent = '¡Sesión iniciada con éxito! Redirigiendo al panel...';
      loginMsg.style.color = '#10b981';
      setTimeout(() => checkAdminSession(), 400);
    } catch (error) {
      loginMsg.textContent = 'Error: ' + (error.message || 'Credenciales incorrectas');
      loginMsg.style.color = '#ef4444';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

// Logout
function setupLogout() {
  const logoutBtnHeader = document.getElementById('admin-logout-btn-header');

  const handleLogout = async () => {
    if (confirm('¿Deseas cerrar sesión en el panel de administración?')) {
      await supabase.auth.signOut();
      checkAdminSession();
    }
  };

  if (logoutBtnHeader) logoutBtnHeader.onclick = handleLogout;
}

// 3. Pestanas Admin: Propiedades vs Mensajes de Contacto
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

/**
 * Redimensiona y comprime una imagen local en el navegador convirtiéndola a WebP (80% calidad, max 1200px)
 * @param {File} file - Archivo de imagen seleccionado
 * @param {number} maxWidth - Ancho máximo permitido (1200px)
 * @param {number} quality - Calidad de compresión (0.80 = 80%)
 * @returns {Promise<File>} Archivo optimizado listo para Supabase
 */
export async function compressAndConvertToWebP(file, maxWidth = 1200, quality = 0.8) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      return resolve(file);
    }

    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(file);

            const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
            const webpFileName = `${baseName.replace(/[^a-zA-Z0-9_-]/g, '_')}.webp`;

            const compressedFile = new File([blob], webpFileName, {
              type: 'image/webp',
              lastModified: Date.now()
            });

            console.log(`📸 Compresión WebP: ${file.name} (${(file.size / 1024).toFixed(1)} KB) ➔ ${webpFileName} (${(compressedFile.size / 1024).toFixed(1)} KB)`);
            resolve(compressedFile);
          },
          'image/webp',
          quality
        );
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// 4. Subida de Imagen Local con Vista Previa
function setupImageUploadPreview() {
  const fileInput = document.getElementById('prop-image-file');
  const uploadLabel = document.getElementById('file-upload-label');
  const uploadContainer = document.getElementById('upload-preview-container');

  if (fileInput) {
    fileInput.addEventListener('change', async (e) => {
      const rawFile = e.target.files[0];
      if (rawFile) {
        if (uploadLabel) uploadLabel.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Optimizando imagen (WebP 80%)...`;

        const file = await compressAndConvertToWebP(rawFile, 1200, 0.8);

        const origKb = (rawFile.size / 1024).toFixed(0);
        const compKb = (file.size / 1024).toFixed(0);

        if (uploadLabel) uploadLabel.textContent = `${file.name} (${compKb} KB)`;

        const reader = new FileReader();
        reader.onload = (event) => {
          if (uploadContainer) {
            uploadContainer.innerHTML = `
              <img src="${event.target.result}" style="max-height: 110px; border-radius: 6px; object-fit: cover; margin-bottom: 0.5rem;" />
              <span style="font-weight:600; color:#10b981; font-size:0.85rem;">
                <i class="fas fa-check-circle"></i> ${file.name}
                <small style="color:#64748b; font-weight:400;">(Optimizada: ${origKb} KB ➔ ${compKb} KB)</small>
              </span>
            `;
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Galería adicional (Máximo 5 imágenes)
  const galleryInput = document.getElementById('prop-gallery-files');
  const galleryContainer = document.getElementById('gallery-preview-container');

  if (galleryInput) {
    galleryInput.addEventListener('change', async (e) => {
      let files = Array.from(e.target.files);
      if (files.length > 5) {
        alert('Solo se pueden subir hasta 5 imágenes adicionales para la galería. Se considerarán las primeras 5.');
        files = files.slice(0, 5);
      }

      if (files.length > 0 && galleryContainer) {
        galleryContainer.innerHTML = '<div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center; padding: 0.5rem;"></div>';
        const innerDiv = galleryContainer.querySelector('div');

        for (const rawFile of files) {
          const file = await compressAndConvertToWebP(rawFile, 1200, 0.8);
          const reader = new FileReader();
          reader.onload = (ev) => {
            const thumb = document.createElement('img');
            thumb.src = ev.target.result;
            thumb.title = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
            thumb.style.cssText = 'width:55px; height:55px; border-radius:6px; object-fit:cover; border:2px solid #10b981;';
            innerDiv.appendChild(thumb);
          };
          reader.readAsDataURL(file);
        }
      }
    });
  }
}

// 5. Crear o Modificar Propiedad
function setupPropertyForm() {
  const propertyForm = document.getElementById('add-property-form');
  const fileInput = document.getElementById('prop-image-file');
  const galleryInput = document.getElementById('prop-gallery-files');
  const uploadContainer = document.getElementById('upload-preview-container');
  const galleryContainer = document.getElementById('gallery-preview-container');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      window.cancelEdit();
    });
  }

  if (propertyForm) {
    propertyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editingId = document.getElementById('editing-property-id').value;
      const msg = document.getElementById('add-property-msg');
      const submitBtn = propertyForm.querySelector('.btn-submit-publish');
      
      const originalBtnHTML = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = editingId 
        ? '<i class="fas fa-spinner fa-spin"></i> Optimizando y guardando cambios...'
        : '<i class="fas fa-spinner fa-spin"></i> Optimizando WebP y publicando...';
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

        if (fileInput && fileInput.files.length > 0) {
          const rawFile = fileInput.files[0];
          // Optimización previa en el navegador
          const file = await compressAndConvertToWebP(rawFile, 1200, 0.8);
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.webp`;
          const filePath = `properties/${fileName}`;

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('property-images')
            .upload(filePath, file, { contentType: 'image/webp', cacheControl: '3600', upsert: true });

          if (!uploadError && uploadData) {
            const { data: publicUrlData } = supabase.storage
              .from('property-images')
              .getPublicUrl(filePath);
            cover_image = publicUrlData.publicUrl;
          } else {
            console.warn('Fallback a Data URL:', uploadError?.message);
            cover_image = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result);
              reader.readAsDataURL(file);
            });
          }
        }

        let targetPropId = editingId;

        if (editingId) {
          // MODIFICAR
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
          msg.style.color = '#10b981';
          window.cancelEdit();
        } else {
          // CREAR
          if (!cover_image) {
            cover_image = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75';
          }

          const { data: newProps, error } = await supabase.from('properties').insert([{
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
          }]).select();

          if (error) throw error;
          if (newProps && newProps.length > 0) {
            targetPropId = newProps[0].id;
          }

          msg.textContent = '¡Propiedad publicada con éxito!';
          msg.style.color = '#10b981';
          propertyForm.reset();

          if (uploadContainer) {
            uploadContainer.innerHTML = `
              <i class="fas fa-image file-upload-icon"></i>
              <span class="file-upload-text" id="file-upload-label">Haz clic o arrastra una foto aquí</span>
            `;
          }
        }

        // Subir galería adicional (máximo 5 imágenes optimizadas en WebP)
        if (targetPropId && galleryInput && galleryInput.files.length > 0) {
          const gFiles = Array.from(galleryInput.files).slice(0, 5);
          const galleryInserts = [];

          for (let i = 0; i < gFiles.length; i++) {
            const rawGFile = gFiles[i];
            const gFile = await compressAndConvertToWebP(rawGFile, 1200, 0.8);
            const gFileName = `gallery/${targetPropId}_${Date.now()}_${i}.webp`;

            const { data: gUploadData } = await supabase.storage
              .from('property-images')
              .upload(gFileName, gFile, { contentType: 'image/webp', cacheControl: '3600', upsert: true });

            let gPublicUrl = null;
            if (gUploadData) {
              const { data: pUrl } = supabase.storage
                .from('property-images')
                .getPublicUrl(gFileName);
              gPublicUrl = pUrl.publicUrl;
            } else {
              gPublicUrl = await new Promise((res) => {
                const r = new FileReader();
                r.onloadend = () => res(r.result);
                r.readAsDataURL(gFile);
              });
            }

            if (gPublicUrl) {
              galleryInserts.push({
                property_id: targetPropId,
                image_url: gPublicUrl,
                display_order: i + 1
              });
            }
          }

          if (galleryInserts.length > 0) {
            await supabase.from('property_images').insert(galleryInserts);
          }

          if (galleryContainer) {
            galleryContainer.innerHTML = `
              <i class="fas fa-images file-upload-icon"></i>
              <span class="file-upload-text" id="gallery-upload-label">Subir imágenes para galería (Máximo 5)</span>
            `;
          }
        }

        loadAdminPropertiesList();
      } catch (err) {
        msg.textContent = 'Error: ' + err.message;
        msg.style.color = '#ef4444';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
      }
    });
  }
}

// 6. Funciones Globales de Administración
window.cancelEdit = function() {
  const propertyForm = document.getElementById('add-property-form');
  const editingIdInput = document.getElementById('editing-property-id');
  const submitBtnText = document.getElementById('submit-btn-text');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  const fileInput = document.getElementById('prop-image-file');
  const uploadContainer = document.getElementById('upload-preview-container');

  if (propertyForm) propertyForm.reset();
  if (editingIdInput) editingIdInput.value = '';
  if (submitBtnText) submitBtnText.textContent = 'Publicar Propiedad';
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

  const fileInput = document.getElementById('prop-image-file');
  if (fileInput) fileInput.required = false;

  const uploadContainer = document.getElementById('upload-preview-container');
  if (uploadContainer && prop.cover_image) {
    uploadContainer.innerHTML = `
      <img src="${prop.cover_image}" style="max-height: 100px; border-radius: 6px; object-fit: cover; margin-bottom: 0.5rem;" />
      <span style="font-weight:500; color:#64748b; font-size:0.85rem;">Foto actual (selecciona un nuevo archivo solo si deseas cambiarla)</span>
    `;
  }

  document.getElementById('submit-btn-text').textContent = 'Guardar Cambios';
  document.getElementById('cancel-edit-btn').style.display = 'inline-flex';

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
  } catch (err) {
    alert('Error al cambiar estado: ' + err.message);
  }
};

window.deleteProperty = async function(id) {
  if (confirm('¿Seguro que deseas eliminar esta propiedad?')) {
    const { error } = await supabase.from('properties').delete().eq('id', id);
    if (!error) {
      loadAdminPropertiesList();
    } else {
      alert('Error: ' + error.message);
    }
  }
};

// 7. Cargar Lista de Propiedades
async function loadAdminPropertiesList(filterText = '') {
  const listContainer = document.getElementById('admin-properties-list-container');
  if (!listContainer) return;

  listContainer.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Cargando propiedades...</div>';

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
        <img src="${item.cover_image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=75'}" class="admin-item-thumb" alt="${item.title}" loading="lazy" />
        
        <div class="admin-item-details">
          <div class="admin-item-top">
            <span class="admin-item-code">${item.code}</span>
            <span class="admin-item-badge ${badgeClass}">${item.operation.toUpperCase()}</span>
            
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
          <div class="action-buttons-group">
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

// 8. Cargar Mensajes de Contacto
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
          <span class="admin-lead-status-tag">${(lead.status || 'NUEVO').toUpperCase()}</span>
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

// 9. Inicialización
document.addEventListener('DOMContentLoaded', () => {
  checkAdminSession();
  setupLoginForm();
  setupLogout();
  setupImageUploadPreview();
  setupPropertyForm();

  const searchInput = document.getElementById('admin-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      loadAdminPropertiesList(e.target.value.toLowerCase().trim());
    });
  }
});
