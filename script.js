let listaItens = []; 
let itemAtualIndex = null; 

// 1. CARREGAR E SALVAR
document.getElementById('jsonInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            listaItens = JSON.parse(e.target.result);
            renderizar();
            alert('Dados carregados!');
        } catch (err) { alert('Erro no JSON.'); }
    };
    reader.readAsText(file);
});

function downloadJson() {
    if (listaItens.length === 0) return alert('Nada para salvar.');
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(listaItens));
    const node = document.createElement('a');
    node.setAttribute("href", dataStr);
    node.setAttribute("download", "cine_tracker_db.json");
    document.body.appendChild(node);
    node.click();
    node.remove();
}

// 2. RENDERIZAR
function renderizar() {
    // Limpa todas as grids
    const grids = {
        watchlist: document.getElementById('grid-watchlist'),
        series: document.getElementById('grid-series'),
        animes: document.getElementById('grid-animes'),
        assistidos: document.getElementById('grid-assistidos')
    };
    
    for (let key in grids) grids[key].innerHTML = '';

    listaItens.forEach((item, index) => {
        const card = criarCard(item, index);
        
        // Lógica de distribuição nas Abas
        if (item.status === 'Concluido') {
            grids.assistidos.appendChild(card);
        } 
        else if (item.status === 'Assistindo') {
            if (item.tipo === 'anime') grids.animes.appendChild(card);
            else if (item.tipo === 'serie') grids.series.appendChild(card);
            else grids.watchlist.appendChild(card); // Fallback para filmes
        } 
        else {
            // Status: Para Assistir
            grids.watchlist.appendChild(card);
        }
    });
}

function criarCard(item, index) {
    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => abrirDetalhes(index);

    const imgSrc = item.imagem || ''; 
    const bgStyle = imgSrc ? '' : 'background: #333; display: flex; align-items: center; justify-content: center; color: #555;';

    let tagClass = 'tag-filme';
    let infoTexto = `${item.duracao || '?'} min`;
    
    if (item.tipo === 'serie') { tagClass = 'tag-serie'; infoTexto = `${item.totalEpisodios} Eps`; }
    else if (item.tipo === 'anime') { tagClass = 'tag-anime'; infoTexto = `${item.totalEpisodios} Eps`; }

    // Se estiver assistindo, mostra progresso no card
    if (item.status === 'Assistindo' && item.episodiosAssistidos) {
        const assistidos = item.episodiosAssistidos.filter(Boolean).length;
        infoTexto = `${assistidos}/${item.totalEpisodios} Vistos`;
    }

    let html = `
        <img src="${imgSrc}" class="card-img" style="${imgSrc ? '' : 'display:none'}">
        <div class="card-img" style="${imgSrc ? 'display:none' : bgStyle}">Sem Capa</div>
        <div class="card-info">
            <div class="card-title">${item.titulo}</div>
            <div class="card-meta">
                <span class="type-tag ${tagClass}">${item.tipo || 'Filme'}</span>
                <span>${infoTexto}</span>
    `;

    if (item.status === 'Concluido') {
        const media = ((parseFloat(item.notas.miguel) + parseFloat(item.notas.edvan) + parseFloat(item.notas.gustavo)) / 3).toFixed(1);
        html += `<span class="rating-badge">⭐ ${media}</span>`;
    }
    
    html += `</div></div>`;
    card.innerHTML = html;
    return card;
}

// 3. ADICIONAR
function openAddModal() {
    document.getElementById('modal-add').style.display = 'flex';
    document.getElementById('add-titulo').value = '';
    document.getElementById('add-duracao').value = '';
    document.getElementById('add-episodios').value = '';
    document.getElementById('add-img').value = '';
    document.getElementById('preview-add').style.display = 'none';
    document.getElementById('add-tipo').value = 'filme';
    toggleCamposTipo();
}

function toggleCamposTipo() {
    const tipo = document.getElementById('add-tipo').value;
    if (tipo === 'filme') {
        document.getElementById('grupo-duracao').style.display = 'block';
        document.getElementById('grupo-episodios').style.display = 'none';
    } else {
        document.getElementById('grupo-duracao').style.display = 'none';
        document.getElementById('grupo-episodios').style.display = 'block';
    }
}

async function salvarItem() {
    const tipo = document.getElementById('add-tipo').value;
    const titulo = document.getElementById('add-titulo').value;
    const imgInput = document.getElementById('add-img');
    
    let novoItem = {
        tipo: tipo,
        titulo: titulo,
        imagem: null,
        status: 'Para Assistir', // Nasce sempre na Lista
        notas: { miguel: 0, edvan: 0, gustavo: 0 }
    };

    if (tipo === 'filme') {
        const duracao = document.getElementById('add-duracao').value;
        if (!titulo) return alert('Titulo obrigatório');
        novoItem.duracao = duracao;
    } else {
        const eps = document.getElementById('add-episodios').value;
        if (!titulo || !eps) return alert('Titulo e Episódios obrigatórios');
        novoItem.totalEpisodios = parseInt(eps);
        novoItem.episodiosAssistidos = Array(parseInt(eps)).fill(false);
    }

    if (imgInput.files && imgInput.files[0]) {
        novoItem.imagem = await toBase64(imgInput.files[0]);
    }

    listaItens.push(novoItem);
    closeModal('modal-add');
    renderizar();
}

// 4. DETALHES, PLAY E AVALIAÇÃO
function abrirDetalhes(index) {
    itemAtualIndex = index;
    const item = listaItens[index];
    const modal = document.getElementById('modal-details');
    
    // Setup Visual Básico
    document.getElementById('det-titulo').innerText = item.titulo;
    document.getElementById('det-img').src = item.imagem || '';
    document.getElementById('det-img').style.display = item.imagem ? 'block' : 'none';
    
    const badge = document.getElementById('det-tipo-badge');
    badge.innerText = (item.tipo || 'FILME').toUpperCase();
    
    // Cores do Badge
    if(item.tipo === 'anime') badge.style.backgroundColor = '#9b59b6';
    else if(item.tipo === 'serie') badge.style.backgroundColor = '#3498db';
    else badge.style.backgroundColor = '#555';

    document.getElementById('det-info').innerText = item.tipo === 'filme' 
        ? `${item.duracao} min` 
        : `${item.totalEpisodios} Episódios`;

    // --- CONTROLE DE ESTADOS (Botões que aparecem) ---
    
    const btnComecar = document.getElementById('btn-comecar');
    const areaEpisodios = document.getElementById('area-episodios');
    const areaAvaliacao = document.getElementById('area-avaliacao');
    const areaNotasShow = document.getElementById('area-notas-show');
    const gridEpisodios = document.getElementById('grid-episodios');

    // Reset total
    btnComecar.style.display = 'none';
    areaEpisodios.style.display = 'none';
    areaAvaliacao.style.display = 'none';
    areaNotasShow.style.display = 'none';

    // Lógica
    if (item.status === 'Concluido') {
        // --- JÁ ACABOU ---
        areaNotasShow.style.display = 'block';
        document.getElementById('show-miguel').innerText = item.notas.miguel;
        document.getElementById('show-edvan').innerText = item.notas.edvan;
        document.getElementById('show-gustavo').innerText = item.notas.gustavo;
        const media = ((parseFloat(item.notas.miguel) + parseFloat(item.notas.edvan) + parseFloat(item.notas.gustavo)) / 3).toFixed(1);
        document.getElementById('show-media').innerText = media;
    
    } else if (item.status === 'Assistindo') {
        // --- ESTÁ VENDO (Séries/Animes) ---
        areaEpisodios.style.display = 'block';
        areaAvaliacao.style.display = 'block'; // Pode concluir a qualquer momento

        // Renderiza Checkboxes
        gridEpisodios.innerHTML = '';
        item.episodiosAssistidos.forEach((assistido, i) => {
            const epDiv = document.createElement('div');
            epDiv.className = assistido ? 'ep-check checked' : 'ep-check';
            epDiv.innerText = i + 1;
            epDiv.onclick = () => {
                item.episodiosAssistidos[i] = !item.episodiosAssistidos[i];
                epDiv.className = item.episodiosAssistidos[i] ? 'ep-check checked' : 'ep-check';
                atualizarProgresso(item);
                renderizar(); // Atualiza o card de fundo também
            };
            gridEpisodios.appendChild(epDiv);
        });
        atualizarProgresso(item);

    } else {
        // --- PARA ASSISTIR (Minha Lista) ---
        if (item.tipo === 'filme') {
            // Filme vai direto para avaliar (Concluir)
            areaAvaliacao.style.display = 'block';
        } else {
            // Série/Anime precisa do "Play" para ir pra aba correta
            btnComecar.style.display = 'block';
        }
    }

    // Limpa inputs de nota se for abrir avaliação
    if(areaAvaliacao.style.display === 'block') {
        document.getElementById('nota-miguel').value = '';
        document.getElementById('nota-edvan').value = '';
        document.getElementById('nota-gustavo').value = '';
    }

    modal.style.display = 'flex';
}

// Ação do botão "Começar a Assistir"
function comecarAssistir() {
    const item = listaItens[itemAtualIndex];
    item.status = 'Assistindo';
    closeModal('modal-details');
    
    // Troca para a aba correta automaticamente
    if (item.tipo === 'anime') switchTab('animes');
    else if (item.tipo === 'serie') switchTab('series');
    
    renderizar();
}

function atualizarProgresso(item) {
    const assistidos = item.episodiosAssistidos.filter(Boolean).length;
    document.getElementById('progresso-texto').innerText = `${assistidos} / ${item.totalEpisodios} Assistidos`;
}

function confirmarConclusao() {
    const nMiguel = document.getElementById('nota-miguel').value;
    const nEdvan = document.getElementById('nota-edvan').value;
    const nGustavo = document.getElementById('nota-gustavo').value;

    if (!nMiguel || !nEdvan || !nGustavo) return alert('Dê todas as notas!');

    listaItens[itemAtualIndex].status = 'Concluido';
    listaItens[itemAtualIndex].notas = {
        miguel: parseFloat(nMiguel),
        edvan: parseFloat(nEdvan),
        gustavo: parseFloat(nGustavo)
    };

    closeModal('modal-details');
    switchTab('assistidos'); // Leva para aba de concluídos
    renderizar();
}

// Helpers
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
function mostrarPreview(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = document.getElementById('preview-add');
            img.src = e.target.result;
            img.style.display = 'block';
        }
        reader.readAsDataURL(input.files[0]);
    }
}
function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.container').forEach(c => c.classList.remove('active'));
    
    document.querySelector(`button[onclick="switchTab('${tab}')"]`).classList.add('active');
    document.getElementById(`container-${tab}`).classList.add('active');
}
const toBase64 = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
});