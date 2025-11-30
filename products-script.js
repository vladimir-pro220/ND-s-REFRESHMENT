document.addEventListener('DOMContentLoaded', () => {
    // Éléments du DOM pour le Filtrage/Tri
    const filterButtons = document.querySelectorAll('.nds-filter-btn');
    const productGrid = document.getElementById('productGrid');
    const productItems = document.querySelectorAll('.nds-product-item');
    const priceRange = document.getElementById('priceRange');
    const priceValueDisplay = document.getElementById('priceValue');
    const productCountDisplay = document.getElementById('productCount');
    const currentCategoryDisplay = document.getElementById('currentCategory');
    const sortSelect = document.querySelector('.nds-sort-select');
    const applyFiltersBtn = document.getElementById('applyFiltersBtn');

    // Éléments du DOM pour le Modal
    const productModalElement = document.getElementById('productModal');
    const productModal = productModalElement ? new bootstrap.Modal(productModalElement) : null;
    const modalTitle = document.getElementById('modalProductName');
    const modalImage = document.getElementById('modalProductImage');
    const modalDescription = document.getElementById('modalProductDescription');
    const modalPriceOptions = document.getElementById('modalPriceOptions');
    const quantityInput = document.getElementById('quantityInput');
    const decreaseQuantityBtn = document.getElementById('decreaseQuantity');
    const increaseQuantityBtn = document.getElementById('increaseQuantity');
    const addToCartModalBtn = document.getElementById('addToCartModalBtn');
    const modalTotalPriceSpan = document.getElementById('modalTotalPrice');
    const quantityUnitDisplay = document.getElementById('quantityUnitDisplay');

    // Variable pour stocker le prix unitaire actuel sélectionné dans la modale
    let currentUnitPrice = 0;

    // --- LOGIQUE DE FILTRAGE ET DE TRI (Conservée) ---

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            const categoryText = button.textContent.trim();
            currentCategoryDisplay.textContent = categoryText;
            // applyFiltersAndSort(); // Appliquer via le bouton pour filtres complexes
        });
    });

    applyFiltersBtn.addEventListener('click', () => {
        applyFiltersAndSort();
    });

    priceRange.addEventListener('input', () => {
        priceValueDisplay.textContent = new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'XOF',
            minimumFractionDigits: 0
        }).format(priceRange.value);
        applyFiltersAndSort(); 
    });
    
    sortSelect.addEventListener('change', applyFiltersAndSort);

    function applyFiltersAndSort() {
        productGrid.classList.add('loading');
        
        const activeCategory = document.querySelector('.nds-filter-btn.active').dataset.filter;
        const maxPrice = parseInt(priceRange.value);
        const activeTags = Array.from(document.querySelectorAll('.nds-checkbox-check input:checked')).map(input => input.value);
        let visibleCount = 0;
        let visibleItems = [];

        productItems.forEach(item => {
            const itemCategory = item.dataset.category;
            const itemPrice = parseInt(item.dataset.price);
            const itemTags = item.dataset.tags ? item.dataset.tags.split(',') : [];

            const categoryMatch = activeCategory === 'all' || itemCategory === activeCategory;
            const priceMatch = itemPrice <= maxPrice;
            const tagMatch = activeTags.every(tag => itemTags.includes(tag));

            if (categoryMatch && priceMatch && tagMatch) {
                item.style.display = 'block'; 
                item.classList.remove('filtered-out');
                visibleItems.push(item);
                visibleCount++;
            } else {
                item.style.display = 'none';
                item.classList.add('filtered-out');
            }
        });

        // Tri des produits visibles
        const sortValue = sortSelect.value;
        if (sortValue) {
            visibleItems.sort((a, b) => {
                const priceA = parseInt(a.dataset.price);
                const priceB = parseInt(b.dataset.price);
                
                if (sortValue === 'price-asc') return priceA - priceB;
                if (sortValue === 'price-desc') return priceB - priceA;
                return 0; 
            });
            visibleItems.forEach(item => productGrid.appendChild(item));
        }

        productCountDisplay.textContent = visibleCount;
        
        setTimeout(() => {
            productGrid.classList.remove('loading');
        }, 400); 
    }
    
    // --- LOGIQUE MODALE ET INTERACTIVITÉ ---

    // Fonction pour mettre à jour le prix total dans la modale
    function updateTotalPrice() {
        const quantity = parseInt(quantityInput.value) || 0;
        const totalPrice = currentUnitPrice * quantity;
        modalTotalPriceSpan.textContent = new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'XOF',
            minimumFractionDigits: 0
        }).format(totalPrice);
    }

    // Gestion de la Quantité dans la Modale
    decreaseQuantityBtn.addEventListener('click', () => {
        let currentValue = parseInt(quantityInput.value);
        if (currentValue > 1) {
            quantityInput.value = currentValue - 1;
            updateTotalPrice();
        }
    });

    increaseQuantityBtn.addEventListener('click', () => {
        let currentValue = parseInt(quantityInput.value);
        quantityInput.value = currentValue + 1;
        updateTotalPrice();
    });

    // Gestion du changement de prix/volume dans la Modale
    productModalElement.addEventListener('change', (e) => {
        if (e.target.name === 'productVolume') {
            currentUnitPrice = parseInt(e.target.dataset.price);
            quantityUnitDisplay.textContent = `(x ${e.target.dataset.unit} choisi)`;
            updateTotalPrice();
        }
    });


    // Écouteur d'événement sur toutes les cartes pour ouvrir la modale
    productGrid.addEventListener('click', (event) => {
        const productCard = event.target.closest('.nds-open-modal');
        
        // Clic sur l'article de la carte
        if (productCard) {
             // Si l'utilisateur clique sur le bouton "Ajouter" rapide, on ne veut pas ouvrir la modale
            if (event.target.closest('.nds-add-to-cart-btn')) {
                // Déclencher l'ajout rapide (1 unité de base)
                handleQuickAddToCart(event.target.closest('.nds-product-item'));
                return; 
            }

            const productItem = productCard.closest('.nds-product-item');
            if (!productItem) return;

            // Extraire les données du produit
            const data = productItem.dataset;
            const name = data.productName;
            const desc = data.productDesc;
            const img = data.productImg;
            const type = data.productType; 

            // 1. Peupler le contenu statique du Modal
            modalTitle.textContent = name;
            modalImage.src = img;
            modalImage.alt = name;
            modalDescription.textContent = desc;

            // 2. Gestion des Options de Prix/Volume (Dynamique)
            let priceHTML = '';
            let defaultPrice = 0;
            let defaultUnit = 'Unité(s)';

            if (type === 'boisson' || type === 'jus') {
                const priceL = data.productPriceL;
                const price05L = data.productPrice05L;

                priceHTML += `
                    <div class="form-check mb-2">
                        <input class="form-check-input" type="radio" name="productVolume" id="volume1L" value="1" data-price="${priceL}" data-unit="Litre(s)" checked>
                        <label class="form-check-label fw-bold" for="volume1L">
                            1 Litre - ${new Intl.NumberFormat('fr-FR').format(priceL)} F CFA
                        </label>
                    </div>
                    ${price05L ? `
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="productVolume" id="volume05L" value="0.5" data-price="${price05L}" data-unit="Demi Litre(s)">
                        <label class="form-check-label" for="volume05L">
                            0.5 Litre - ${new Intl.NumberFormat('fr-FR').format(price05L)} F CFA
                        </label>
                    </div>` : ''}
                `;
                defaultPrice = parseInt(priceL);
                defaultUnit = 'Litre(s)';
                quantityUnitDisplay.textContent = `(x ${defaultUnit} choisi)`;

            } else {
                // Cas des Pâtisseries/Traiteur/Mix (unité simple)
                const price = data.price;
                priceHTML += `
                    <div class="mb-2">
                        <span class="fw-bold nds-price display-6">${new Intl.NumberFormat('fr-FR').format(price)} F CFA</span>
                        <span class="text-muted small"> / Unité</span>
                        <input class="d-none" type="radio" name="productVolume" value="1" data-price="${price}" data-unit="Unité(s)" checked>
                    </div>
                `;
                defaultPrice = parseInt(price);
                defaultUnit = 'Unité(s)';
                quantityUnitDisplay.textContent = `(x ${defaultUnit} choisi)`;
            }
            
            modalPriceOptions.innerHTML = priceHTML;

            // 3. Initialiser la quantité et le prix
            quantityInput.value = 1;
            currentUnitPrice = defaultPrice;
            updateTotalPrice(); 
            
            // Stocker l'ID du produit pour l'action du panier
            addToCartModalBtn.dataset.productId = name.replace(/\s/g, '-').toLowerCase(); 
            
            // 4. Ouvrir le modal
            if (productModal) {
                productModal.show();
            }
        }
    });
    
    // Logique du bouton Ajouter au panier dans la MODALE
    addToCartModalBtn.addEventListener('click', () => {
        const selectedVolumeRadio = document.querySelector('input[name="productVolume"]:checked');
        const quantity = parseInt(quantityInput.value);
        const unit = selectedVolumeRadio ? selectedVolumeRadio.dataset.unit : 'Unité(s)';
        const unitPrice = currentUnitPrice;
        const productName = modalTitle.textContent;
        const totalCost = unitPrice * quantity;

        // ** SIMULATION DE L'AJOUT AU PANIER **
        console.log(`Ajout au panier: ${quantity} x ${productName} (${unit}) pour ${totalCost} XOF`);
        
        // Mise à jour simulée du compteur du panier
        const cartCount = document.getElementById('cart-count');
        let currentCartCount = parseInt(cartCount.textContent);
        cartCount.textContent = currentCartCount + quantity;
        
        // Feedback visuel
        addToCartModalBtn.innerHTML = `<i class="fas fa-check"></i> ${quantity} ${unit} Ajouté !`;
        addToCartModalBtn.classList.remove('nds-cta-btn');
        addToCartModalBtn.classList.add('btn-success');
        
        setTimeout(() => {
            if (productModal) productModal.hide();
        }, 1000);
        
        // Réinitialisation après fermeture
        setTimeout(() => {
            addToCartModalBtn.innerHTML = `<i class="fas fa-shopping-basket me-2"></i> Ajouter au Panier pour <span id="modalTotalPrice">0 XOF</span>`;
            addToCartModalBtn.classList.remove('btn-success');
            addToCartModalBtn.classList.add('nds-cta-btn');
        }, 1500);
    });

    // Logique d'Ajout Rapide depuis la Carte (Ajoute 1 unité de la taille par défaut)
    function handleQuickAddToCart(productItem) {
        const btn = productItem.querySelector('.nds-add-to-cart-btn');
        const originalText = btn.innerHTML;
        const originalClass = btn.className;

        // Récupérer le prix par défaut (1L ou 1 Unité)
        const data = productItem.dataset;
        const type = data.productType;
        let unit;
        if (type === 'boisson' || type === 'jus') {
             unit = '1L';
        } else {
             unit = 'unité';
        }
        
        // Simulation de l'ajout au panier
        btn.innerHTML = `<i class="fas fa-check"></i> Ajouté (${unit})!`;
        btn.classList.remove('nds-add-to-cart-btn');
        btn.classList.add('btn-success');
        
        // Mise à jour simulée du compteur 
        const cartCount = document.getElementById('cart-count');
        let currentCartCount = parseInt(cartCount.textContent);
        cartCount.textContent = currentCartCount + 1;
        
        // Réinitialisation après 1.5s
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.className = originalClass;
        }, 1500);
    } 
    
    // Initialisation au chargement de la page
    applyFiltersAndSort();
});