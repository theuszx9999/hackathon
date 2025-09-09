const API_BASE_URL = 'http://hackathon.tecnologia.ws/api';

const recentFoundSection = document.getElementById('recent-found-section');
const allLostSection = document.getElementById('all-lost-section');
const detailsView = document.getElementById('details-view');
const createView = document.getElementById('create-view');

const addItemFloatBtn = document.getElementById('add-item-float-btn');
const backFromDetailsBtn = document.getElementById('back-from-details-btn');
const backFromCreateBtn = document.getElementById('back-from-create-btn');
const createForm = document.getElementById('create-form');
const recentItemList = document.getElementById('recent-item-list');
const allLostItemList = document.getElementById('all-lost-item-list');
const itemDetailsContent = document.getElementById('item-details-content');

const photoInput = document.getElementById('photo');
const photoLabel = document.querySelector('.photo-label');
const photoPreview = document.getElementById('photo-preview');

let currentLatitude = null;
let currentLongitude = null;

async function getItems(status = 'all') {
    let url = `${API_BASE_URL}/items`;
    const params = [];

    if (status && status !== 'all') {
        params.push(`status=${status.toUpperCase()}`);
    }

    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching items:', error);
        alert('Falha ao carregar itens.');
        return [];
    }
}

async function createItem(formData) {
    if (currentLatitude !== null && currentLongitude !== null) {
        formData.append('latitude', currentLatitude);
        formData.append('longitude', currentLongitude);
    } else {
        formData.append('latitude', 0);
        formData.append('longitude', 0);
    }
    
    formData.append('status', 'LOST');

    try {
        const response = await fetch(`${API_BASE_URL}/items`, {
            method: 'POST',
            body: formData,
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Falha ao criar item');
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating item:', error);
        alert(`Erro ao criar item: ${error.message}`);
        throw error;
    }
}

async function getItemDetails(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/items/${id}`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching item details:', error);
        alert('Falha ao carregar detalhes do item.');
    }
}

async function updateItemStatus(id, newStatus) {
    try {
        const response = await fetch(`${API_BASE_URL}/items/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
        });
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating item status:', error);
        alert('Falha ao atualizar o status do item.');
    }
}

function showView(view) {
    recentFoundSection.classList.remove('active');
    allLostSection.classList.remove('active');
    detailsView.classList.remove('active');
    createView.classList.remove('active');

    if (view === recentFoundSection || view === allLostSection) {
        recentFoundSection.classList.add('active');
        allLostSection.classList.add('active');
        addItemFloatBtn.style.display = 'block';
    } else {
        view.classList.add('active');
        addItemFloatBtn.style.display = 'none';
    }
}

function createItemCard(item) {
    const div = document.createElement('div');
    div.className = 'item-card';
    div.dataset.id = item.id;

    const photoSrc = item.photo ? `data:${item.mime_type};base64,${item.photo}` : 'placeholder.png';

    div.innerHTML = `
        <img src="${photoSrc}" alt="${item.name}">
        <h4>${item.name}</h4>
        <p>${item.description ? item.description.substring(0, 40) + '...' : 'Sem descrição'}</p>
        <span class="status-badge status-${item.status.toLowerCase()}">${item.status === 'LOST' ? 'Perdido' : 'Achado'}</span>
    `;
    div.addEventListener('click', () => renderItemDetails(item.id));
    return div;
}

async function renderAllItems() {
    showView(recentFoundSection);
    
    recentItemList.innerHTML = '<div class="loading">Carregando itens...</div>';
    allLostItemList.innerHTML = '<div class="loading">Carregando itens...</div>';

    const foundItems = await getItems('found');
    recentItemList.innerHTML = '';
    if (foundItems.length === 0) {
        recentItemList.innerHTML = '<p>Nenhum item achado recentemente.</p>';
    } else {
        foundItems.slice(0, 5).forEach(item => { 
            recentItemList.appendChild(createItemCard(item));
        });
    }

    const allLostItems = await getItems('lost');
    allLostItemList.innerHTML = '';
    if (allLostItems.length === 0) {
        allLostItemList.innerHTML = '<p>Nenhum item perdido encontrado.</p>';
    } else {
        allLostItems.forEach(item => {
            allLostItemList.appendChild(createItemCard(item));
        });
    }
}

async function renderItemDetails(id) {
    showView(detailsView);
    itemDetailsContent.innerHTML = '<div>Carregando detalhes...</div>';
    const item = await getItemDetails(id);

    if (!item) {
        itemDetailsContent.innerHTML = '<div>Item não encontrado.</div>';
        return;
    }

    const photoSrc = item.photo ? `data:${item.mime_type};base64,${item.photo}` : 'placeholder.png';
    const newStatus = item.status === 'LOST' ? 'FOUND' : 'LOST';

    // Conteúdo HTML corrigido para incluir as informações de contato
    itemDetailsContent.innerHTML = `
        <img src="${photoSrc}" alt="${item.name}">
        <h2>${item.name}</h2>
        <p><strong>Descrição:</strong> ${item.description || 'N/A'}</p>
        <p><strong>Status:</strong> <span class="status-${item.status.toLowerCase()}">${item.status === 'LOST' ? 'Perdido' : 'Achado'}</span></p>
        <p><strong>Localização:</strong> ${item.latitude}, ${item.longitude}</p>
        <p><strong>Telefone:</strong> ${item.contact_phone || 'Não Informado'}</p>
        <p><strong>Email:</strong> ${item.contact_email || 'Não Informado'}</p>
        <button id="update-status-btn">${item.status === 'LOST' ? 'Marcar como Achado' : 'Marcar como Perdido'}</button>
    `;

    document.getElementById('update-status-btn').addEventListener('click', async () => {
        await updateItemStatus(item.id, newStatus);
        renderItemDetails(item.id);
        renderAllItems();
    });
}

addItemFloatBtn.addEventListener('click', () => {
    obterLocalizacao()
        .then(() => {
            showView(createView);
            photoPreview.style.display = 'none';
            photoPreview.src = '';
            photoLabel.style.opacity = '1';
        })
        .catch(error => {
            alert(error);
            console.error(error);
        });
});

backFromDetailsBtn.addEventListener('click', () => {
    renderAllItems();
});

backFromCreateBtn.addEventListener('click', () => {
    renderAllItems();
});

createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    document.getElementById('submit-btn').textContent = 'Enviando...';
    document.getElementById('submit-btn').disabled = true;

    const nameInput = document.getElementById('name');
    formData.append('name', nameInput.value);

    try {
        await createItem(formData);
        alert('Item criado com sucesso!');
        e.target.reset();
        photoPreview.style.display = 'none';
        photoPreview.src = '';
        photoLabel.style.opacity = '1';
        renderAllItems();
    } catch (error) {
    } finally {
        document.getElementById('submit-btn').textContent = 'Criar Item';
        document.getElementById('submit-btn').disabled = false;
    }
});

photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            photoPreview.src = event.target.result;
            photoPreview.style.display = 'block'; 
            photoLabel.style.opacity = '0';
        };
        reader.readAsDataURL(file);
    }
});

function obterLocalizacao() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject('Geolocalização não suportada no seu navegador.');
        } else {
            navigator.geolocation.getCurrentPosition(
                pos => {
                    currentLatitude = pos.coords.latitude;
                    currentLongitude = pos.coords.longitude;
                    resolve();
                },
                err => {
                    console.error('Erro ao obter localização:', err);
                    reject('Erro ao obter a localização. Por favor, permita o acesso à sua localização.');
                }
            );
        }
    });
}

document.addEventListener('DOMContentLoaded', renderAllItems);