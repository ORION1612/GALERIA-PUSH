let stripe;
let currentGalleries = [];
let currentGalleryImages = [];
let currentImageIndex = 0;
let currentGalleryId = null;

// Inicializar Stripe
async function initStripe() {
    try {
        const response = await fetch('/api/stripe-config');
        const { publicKey } = await response.json();
        stripe = Stripe(publicKey);
    } catch (error) {
        console.warn('Stripe no configurado', error);
    }
}

// Cargar galerías al iniciar
document.addEventListener('DOMContentLoaded', async () => {
    initStripe();
    setupUploadArea();
    loadGalleries();
});

// Cargar galerías desde el servidor
async function loadGalleries() {
    try {
        const response = await fetch('/api/galleries');
        currentGalleries = await response.json();
        renderGalleries(currentGalleries);
    } catch (error) {
        console.error('Error al cargar galerías:', error);
        document.getElementById('galleries-container').innerHTML = 
            '<div class="loading">Error al cargar galerías</div>';
    }
}

// Renderizar galerías
function renderGalleries(galleries) {
    const container = document.getElementById('galleries-container');
    
    if (galleries.length === 0) {
        container.innerHTML = '<div class="loading">No hay galerías disponibles. ¡Sube la primera!</div>';
        return;
    }

    container.innerHTML = galleries.map(gallery => `
        <div class="gallery-card" onclick="openGallery('${gallery.id}')">
            <img src="${gallery.cover}" alt="${gallery.name}" class="gallery-cover" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22280%22 height=%22200%22%3E%3Crect fill=%22%23ddd%22 width=%22280%22 height=%22200%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2220%22 fill=%22%23999%22%3EPrimera Imagen%3C/text%3E%3C/svg%3E'">
            <div class="gallery-info">
                <div class="gallery-name">${gallery.name}</div>
                <div class="gallery-count">📷 ${gallery.count} imágenes</div>
            </div>
        </div>
    `).join('');
}

// Abrir galería en modal
async function openGallery(galleryId) {
    currentGalleryId = galleryId;
    currentImageIndex = 0;

    try {
        const response = await fetch(`/api/gallery/${galleryId}`);
        const data = await response.json();
        currentGalleryImages = data.images;

        if (currentGalleryImages.length === 0) {
            alert('No hay imágenes en esta galería');
            return;
        }

        // Actualizar modal
        const gallery = currentGalleries.find(g => g.id === galleryId);
        document.getElementById('modal-gallery-title').textContent = gallery.name;
        document.getElementById('modal-gallery-info').textContent = `${currentGalleryImages.length} imágenes`;
        document.getElementById('total-images').textContent = currentGalleryImages.length;

        displayImage(0);
        document.getElementById('gallery-modal').classList.add('show');
    } catch (error) {
        console.error('Error al cargar galería:', error);
        alert('Error al cargar la galería');
    }
}

// Mostrar imagen en modal
function displayImage(index) {
    if (index < 0 || index >= currentGalleryImages.length) return;

    currentImageIndex = index;
    const image = currentGalleryImages[index];
    
    const imgElement = document.getElementById('modal-image');
    imgElement.src = image.url;
    imgElement.alt = image.name;
    
    document.getElementById('current-image').textContent = index + 1;
}

// Navegación de imágenes
function nextImage() {
    if (currentImageIndex < currentGalleryImages.length - 1) {
        displayImage(currentImageIndex + 1);
    }
}

function prevImage() {
    if (currentImageIndex > 0) {
        displayImage(currentImageIndex - 1);
    }
}

// Cerrar modal
function closeGalleryModal() {
    document.getElementById('gallery-modal').classList.remove('show');
    currentGalleryImages = [];
}

// Cerrar modal al hacer clic fuera
document.addEventListener('click', (e) => {
    const modal = document.getElementById('gallery-modal');
    if (e.target === modal) {
        closeGalleryModal();
    }
});

// Filtrar galerías
function filterGalleries(filter) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Por ahora mostrar todas
    renderGalleries(currentGalleries);
}

// Descargar galería completa (simulado)
function downloadGallery() {
    if (!currentGalleryImages.length) return;
    alert(`📥 Descarga de ${currentGalleryImages.length} imágenes iniciada`);
    // En producción, crear un ZIP del lado del servidor
}

// Pagar por galería
async function payForGallery() {
    if (!stripe || !currentGalleryImages.length) {
        alert('Galería no disponible');
        return;
    }

    try {
        const gallery = currentGalleries.find(g => g.id === currentGalleryId);
        const amount = 9.99; // Precio en dólares

        const response = await fetch('/api/create-checkout-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                amount: amount,
                packageName: gallery.name
            })
        });

        const { sessionId, error } = await response.json();

        if (error) {
            alert('Error: ' + error);
            return;
        }

        // Redirigir a Stripe
        const result = await stripe.redirectToCheckout({ sessionId });
        if (result.error) {
            alert('Error en pago: ' + result.error.message);
        }
    } catch (error) {
        console.error('Error al procesar pago:', error);
        alert('Error al procesar el pago');
    }
}

// CONFIGURAR ÁREA DE SUBIDA
function setupUploadArea() {
    const uploadArea = document.getElementById('upload-area');
    const zipInput = document.getElementById('zip-input');

    // Click para seleccionar archivo
    uploadArea.addEventListener('click', () => zipInput.click());

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#ec4899';
        uploadArea.style.background = 'rgba(236, 72, 153, 0.1)';
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = '#6366f1';
        uploadArea.style.background = 'rgba(99, 102, 241, 0.05)';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#6366f1';
        uploadArea.style.background = 'rgba(99, 102, 241, 0.05)';
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            uploadFile(files[0]);
        }
    });

    // Cambio de input
    zipInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            uploadFile(e.target.files[0]);
        }
    });
}

// Subir archivo
async function uploadFile(file) {
    if (!file.name.toLowerCase().endsWith('.zip')) {
        alert('Por favor selecciona un archivo ZIP');
        return;
    }

    const formData = new FormData();
    formData.append('zipFile', file);

    const progressBar = document.getElementById('upload-progress');
    const uploadArea = document.getElementById('upload-area');
    const uploadResult = document.getElementById('upload-result');

    uploadArea.style.display = 'none';
    progressBar.style.display = 'block';

    try {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                document.getElementById('progress-fill').style.width = percentComplete + '%';
                document.getElementById('progress-text').textContent = 
                    `Subiendo... ${Math.round(percentComplete)}%`;
            }
        });

        xhr.addEventListener('load', async () => {
            if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                progressBar.style.display = 'none';
                uploadResult.style.display = 'block';
                document.getElementById('upload-message').innerHTML = `
                    <p>✅ ${response.count} imágenes extraídas correctamente</p>
                    <p>Paquete: <strong>${response.packageId}</strong></p>
                `;
                
                // Recargar galerías después de 2 segundos
                setTimeout(() => {
                    resetUploadForm();
                    loadGalleries();
                }, 2000);
            } else {
                progressBar.style.display = 'none';
                uploadArea.style.display = 'block';
                alert('Error al subir archivo: ' + xhr.statusText);
            }
        });

        xhr.addEventListener('error', () => {
            progressBar.style.display = 'none';
            uploadArea.style.display = 'block';
            alert('Error en la subida');
        });

        xhr.open('POST', '/api/upload-zip');
        xhr.send(formData);
    } catch (error) {
        console.error('Error:', error);
        progressBar.style.display = 'none';
        uploadArea.style.display = 'block';
        alert('Error al subir archivo');
    }
}

// Resetear formulario de subida
function resetUploadForm() {
    document.getElementById('upload-area').style.display = 'block';
    document.getElementById('upload-progress').style.display = 'none';
    document.getElementById('upload-result').style.display = 'none';
    document.getElementById('zip-input').value = '';
    document.getElementById('progress-fill').style.width = '0%';
}

// Funciones de scroll
function scrollToHome() {
    document.getElementById('home-section').scrollIntoView({ behavior: 'smooth' });
}

function scrollToGallery() {
    document.getElementById('gallery-section').scrollIntoView({ behavior: 'smooth' });
}

function scrollToUpload() {
    document.getElementById('upload-section').scrollIntoView({ behavior: 'smooth' });
}

// Navegación por teclado en modal
document.addEventListener('keydown', (e) => {
    if (!document.getElementById('gallery-modal').classList.contains('show')) return;
    
    if (e.key === 'ArrowRight') nextImage();
    if (e.key === 'ArrowLeft') prevImage();
    if (e.key === 'Escape') closeGalleryModal();
});
