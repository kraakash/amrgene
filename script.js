document.addEventListener('DOMContentLoaded', function () {
    // DOM Elements
    const form = document.getElementById('geneForm');
    const tableBody = document.querySelector('#genesTable tbody');
    const modal = document.getElementById('geneModal');
    const closeBtn = document.querySelector('.close-btn');
    const globalSearchInput = document.getElementById('globalSearch');
    const searchPathogenInput = document.getElementById('searchPathogen');
    const searchGeneInput = document.getElementById('searchGene');

    // Auth Elements
    const loginBtn = document.getElementById('loginBtn');
    const loginModal = document.getElementById('loginModal');
    const closeLoginBtn = document.getElementById('closeLogin');
    const loginForm = document.getElementById('loginForm');

    // State
    let allGenes = [];
    let displayedGenes = [];
    let currentPage = 1;
    const itemsPerPage = 5;
    let isAdmin = false;

    // Determine API Base URL
    // For local development with Live Server, use localhost:3000
    // For production (Netlify) or localhost:3000, use relative path with Netlify functions
    const isLocalDev = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && window.location.port !== '3000';
    const BASE_URL = isLocalDev ? 'http://localhost:3000' : '/.netlify/functions/api';

    // Initial Load
    loadGenes();

    // Event Listeners
    form.addEventListener('submit', handleFormSubmit);

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
        if (e.target === loginModal) closeLoginModal();
    });

    if (globalSearchInput) {
        globalSearchInput.addEventListener('input', (e) => handleGlobalSearch(e.target.value));
    }

    // Auth Event Listeners
    if (loginBtn) {
        loginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (isAdmin) {
                handleLogout();
            } else {
                openLoginModal();
            }
        });
    }

    if (closeLoginBtn) {
        closeLoginBtn.addEventListener('click', closeLoginModal);
    }

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // --- Core Functions ---

    async function loadGenes() {
        try {
            const response = await fetch(`${BASE_URL}/genes`);
            if (!response.ok) throw new Error('Failed to fetch genes');

            allGenes = await response.json();
            displayedGenes = [...allGenes];

            // Sort by ID descending (newest first) by default
            allGenes.sort((a, b) => b.id - a.id);

            renderTable(true); // true = reset pagination
            loadRecentData();
        } catch (error) {
            console.error('Error loading genes:', error);
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Error loading data. Please ensure the server is running.</td></tr>';
        }
    }

    function renderTable(reset = false) {
        if (reset) {
            tableBody.innerHTML = '';
            currentPage = 1;
        }

        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const genesToShow = displayedGenes.slice(start, end);

        genesToShow.forEach(gene => {
            const row = document.createElement('tr');

            // Conditional Delete Button
            const deleteBtnHtml = isAdmin
                ? `<button class="btn btn-delete" onclick="deleteGene(${gene.id})"><i class="fas fa-trash"></i></button>`
                : '';

            row.innerHTML = `
                <td>${gene.pathogen || 'N/A'}</td>
                <td>${gene.amr_gene || 'N/A'}</td>
                <td>${gene.drug_class || 'N/A'}</td>
                <td>${gene.resistance || 'N/A'}</td>
                <td class="action-buttons">
                    <button class="btn btn-view" onclick="viewGene(${gene.id})"><i class="fas fa-eye"></i> View</button>
                    ${deleteBtnHtml}
                </td>
            `;
            tableBody.appendChild(row);
        });

        // Hide "Load More" if no more data
        const loadMoreBtn = document.querySelector('button[onclick="loadMore()"]');
        if (loadMoreBtn) {
            loadMoreBtn.style.display = (end >= displayedGenes.length) ? 'none' : 'inline-block';
        }
    }

    window.loadMore = function () {
        currentPage++;
        renderTable(false);
    };

    // --- Auth Functions ---

    function openLoginModal() {
        loginModal.style.display = 'block';
    }

    function closeLoginModal() {
        loginModal.style.display = 'none';
        document.getElementById('loginForm').reset();
    }

    function handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        // Simple hardcoded check
        if (username === 'admin' && password === '5609@Admin') {
            isAdmin = true;
            document.body.classList.add('is-admin');
            loginBtn.textContent = 'Logout';
            closeLoginModal();
            renderTable(true); // Re-render to show delete buttons
            alert('Logged in as Admin');
        } else {
            alert('Invalid credentials');
        }
    }

    function handleLogout() {
        isAdmin = false;
        document.body.classList.remove('is-admin');
        loginBtn.textContent = 'Login';
        renderTable(true); // Re-render to hide delete buttons
        alert('Logged out');
    }

    // --- Search Functions ---

    function handleGlobalSearch(query) {
        query = query.toLowerCase();
        displayedGenes = allGenes.filter(gene => {
            return (
                (gene.pathogen && gene.pathogen.toLowerCase().includes(query)) ||
                (gene.amr_gene && gene.amr_gene.toLowerCase().includes(query)) ||
                (gene.drug_class && gene.drug_class.toLowerCase().includes(query)) ||
                (gene.mechanism && gene.mechanism.toLowerCase().includes(query))
            );
        });
        renderTable(true);
    }

    window.searchGenes = function () {
        const pathogenQuery = searchPathogenInput.value.toLowerCase();
        const geneQuery = searchGeneInput.value.toLowerCase();

        displayedGenes = allGenes.filter(gene => {
            const matchPathogen = !pathogenQuery || (gene.pathogen && gene.pathogen.toLowerCase().includes(pathogenQuery));
            const matchGene = !geneQuery || (gene.amr_gene && gene.amr_gene.toLowerCase().includes(geneQuery));
            return matchPathogen && matchGene;
        });
        renderTable(true);
    };

    window.clearSearch = function () {
        searchPathogenInput.value = '';
        searchGeneInput.value = '';
        if (globalSearchInput) globalSearchInput.value = '';
        displayedGenes = [...allGenes];
        renderTable(true);
    };

    // --- Modal Functions ---

    window.viewGene = function (id) {
        const gene = allGenes.find(g => g.id === id);
        if (!gene) return;

        const modalDetails = document.getElementById('modalDetails');
        const modalSequence = document.getElementById('modalSequence');

        // Helper to create detail item
        const createDetail = (label, value) => `
            <div class="detail-item">
                <span class="detail-label">${label}</span>
                <span class="detail-value">${value || 'N/A'}</span>
            </div>
        `;

        modalDetails.innerHTML = `
            ${createDetail('ID', gene.id)}
            ${createDetail('Pathogen', gene.pathogen)}
            ${createDetail('AMR Gene', gene.amr_gene)}
            ${createDetail('NCBI Accession', gene.ncbi_accession)}
            ${createDetail('Drug Class', gene.drug_class)}
            ${createDetail('Family', gene.family)}
            ${createDetail('Resistance', gene.resistance)}
            ${createDetail('Mechanism', gene.mechanism)}
            ${createDetail('Source Database', gene.source_db)}
            ${createDetail('PubMed ID', gene.pubmed_id)}
            ${createDetail('Year Reported', gene.year_reported)}
            ${createDetail('Country', gene.country)}
            ${createDetail('Curator', gene.curator)}
            ${createDetail('RP Reference', gene.rp_reference)}
        `;

        modalSequence.textContent = gene.protein_fasta_sequence || 'No sequence data available.';

        modal.style.display = 'block';
    };

    function closeModal() {
        modal.style.display = 'none';
    }

    // --- Recent Data ---

    function loadRecentData() {
        const recentContainer = document.getElementById('recentItems');
        if (!recentContainer) return;

        // Take top 3 recent items (assuming allGenes is sorted by ID desc)
        const recentGenes = allGenes.slice(0, 3);

        recentContainer.innerHTML = recentGenes.map(gene => `
            <div class="recent-item">
                <h4>${gene.amr_gene || 'Unknown Gene'}</h4>
                <div class="date">Added: ${new Date().toLocaleDateString()}</div>
                <div class="gene">${gene.pathogen || 'Unknown Pathogen'}</div>
            </div>
        `).join('');
    }

    window.viewAllRecent = function () {
        // Just scroll to top for now, or could implement a specific filter
        window.scrollTo({ top: document.querySelector('.table-section').offsetTop, behavior: 'smooth' });
    };

    // --- Form & Delete ---

    async function handleFormSubmit(e) {
        e.preventDefault();

        const formData = {
            pathogen: document.getElementById('pathogen').value,
            ncbi_accession: document.getElementById('ncbi_accession').value,
            amr_gene: document.getElementById('amr_gene').value,
            drug_class: document.getElementById('drug_class').value,
            family: document.getElementById('family').value,
            resistance: document.getElementById('resistance').value,
            mechanism: document.getElementById('mechanism').value,
            pubmed_id: document.getElementById('pubmed_id').value,
            source_db: document.getElementById('source_db').value,
            year_reported: document.getElementById('year_reported').value,
            country: document.getElementById('country').value,
            curator: document.getElementById('curator').value,
            protein_fasta_sequence: document.getElementById('protein_fasta_sequence').value,
            rp_reference: document.getElementById('rp_reference').value
        };

        try {
            const response = await fetch(`${BASE_URL}/genes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                form.reset();
                loadGenes(); // Reload to show new data
                alert('Gene added successfully!');
            } else {
                throw new Error('Server responded with error');
            }
        } catch (error) {
            alert('Error adding gene: ' + error.message);
        }
    }

    // Full Table Elements
    const viewFullTableBtn = document.getElementById('viewFullTableBtn');
    const fullTableModal = document.getElementById('fullTableModal');
    const closeFullTableBtn = document.getElementById('closeFullTable');
    const fullTableSearchInput = document.getElementById('fullTableSearch');
    const fullGenesTableBody = document.querySelector('#fullGenesTable tbody');

    // ... (existing code) ...

    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
        if (e.target === loginModal) closeLoginModal();
        if (e.target === fullTableModal) closeFullTableModal();
    });

    // ... (existing code) ...

    // Full Table Event Listeners
    if (viewFullTableBtn) {
        viewFullTableBtn.addEventListener('click', openFullTableModal);
    }

    if (closeFullTableBtn) {
        closeFullTableBtn.addEventListener('click', closeFullTableModal);
    }

    if (fullTableSearchInput) {
        fullTableSearchInput.addEventListener('input', (e) => handleFullTableSearch(e.target.value));
    }

    // ... (existing code) ...

    // --- Full Table Functions ---

    function openFullTableModal() {
        fullTableModal.style.display = 'block';
        renderFullTable(allGenes);
    }

    function closeFullTableModal() {
        fullTableModal.style.display = 'none';
    }

    function renderFullTable(genes) {
        fullGenesTableBody.innerHTML = '';
        genes.forEach(gene => {
            const row = document.createElement('tr');

            // Conditional Delete Button (reusing admin logic)
            const deleteBtnHtml = isAdmin
                ? `<button class="btn btn-delete" onclick="deleteGene(${gene.id})"><i class="fas fa-trash"></i></button>`
                : '';

            row.innerHTML = `
                <td>${gene.pathogen || 'N/A'}</td>
                <td>${gene.amr_gene || 'N/A'}</td>
                <td>${gene.drug_class || 'N/A'}</td>
                <td>${gene.resistance || 'N/A'}</td>
                <td class="action-buttons">
                    <button class="btn btn-view" onclick="viewGene(${gene.id})"><i class="fas fa-eye"></i> View</button>
                    ${deleteBtnHtml}
                </td>
            `;
            fullGenesTableBody.appendChild(row);
        });
    }

    function handleFullTableSearch(query) {
        query = query.toLowerCase();
        const filteredGenes = allGenes.filter(gene => {
            return (
                (gene.pathogen && gene.pathogen.toLowerCase().includes(query)) ||
                (gene.amr_gene && gene.amr_gene.toLowerCase().includes(query)) ||
                (gene.drug_class && gene.drug_class.toLowerCase().includes(query)) ||
                (gene.mechanism && gene.mechanism.toLowerCase().includes(query))
            );
        });
        renderFullTable(filteredGenes);
    }

    window.deleteGene = async function (id) {
        if (confirm('Are you sure you want to delete this gene?')) {
            try {
                const response = await fetch(`${BASE_URL}/genes/${id}`, { method: 'DELETE' });
                if (response.ok) {
                    loadGenes();
                    // Also refresh full table if open
                    if (fullTableModal.style.display === 'block') {
                        renderFullTable(allGenes.filter(g => g.id !== id));
                    }
                    alert('Gene deleted successfully!');
                } else {
                    throw new Error('Failed to delete');
                }
            } catch (error) {
                alert('Error deleting gene: ' + error.message);
            }
        }
    };

    // About Section Toggle
    const aboutLink = document.getElementById('aboutLink');
    const browseLink = document.getElementById('browseLink');
    const aboutSection = document.getElementById('aboutSection');
    const mainContent = document.getElementById('mainContent');

    if (aboutLink) {
        aboutLink.addEventListener('click', (e) => {
            e.preventDefault();
            toggleAbout();
        });
    }

    if (browseLink) {
        browseLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (aboutSection.style.display === 'block') {
                toggleAbout();
            }
        });
    }

    window.toggleAbout = function () {
        if (aboutSection.style.display === 'none' || !aboutSection.style.display) {
            // Show About, hide main content
            aboutSection.style.display = 'block';
            mainContent.style.display = 'none';
            aboutLink.classList.add('active');
            browseLink.classList.remove('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            // Show main content, hide About
            aboutSection.style.display = 'none';
            mainContent.style.display = 'block';
            browseLink.classList.add('active');
            aboutLink.classList.remove('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };
});