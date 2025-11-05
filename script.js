// ========================================
// CONFIGURAZIONE E VARIABILI GLOBALI
// ========================================

// URL dell'API per recuperare i libri
const BOOKS_API_URL = "https://striveschool-api.herokuapp.com/books";

// Array che conterrà il carrello degli acquisti (caricato da localStorage all'avvio)
let cart = loadCart();

// Array che conterrà tutti i libri ricevuti dall'API (per lookup rapidi)
let allBooks = [];

// ========================================
// FUNZIONI PER GESTIRE I DATI
// ========================================

/**
 * Effettua una richiesta GET all'API per recuperare i libri.
 *
 * BEST PRACTICE:
 * - Usa async/await invece di .then() per maggiore leggibilità
 * - Gestisce gli errori con try/catch per evitare che l'app si blocchi
 * - Controlla response.ok per verificare che la risposta HTTP sia valida
 *
 * @returns {Promise<Array|null>} Array di libri o null in caso di errore
 */
async function fetchBooks() {
  try {
    // Effettua la richiesta HTTP GET all'endpoint
    const response = await fetch(BOOKS_API_URL);

    // Verifica che la risposta sia OK (status 200-299)
    // Se non lo è, lancia un errore con il codice di stato
    if (!response.ok) {
      throw new Error(`Errore HTTP: ${response.status}`);
    }

    // Converte la risposta in formato JSON
    const books = await response.json();

    // Restituisce l'array di libri
    return books;
  } catch (error) {
    // In caso di errore (rete, parsing, ecc.), lo logga in console
    console.error("Impossibile recuperare i libri:", error);

    // Restituisce null per indicare che la richiesta è fallita
    return null;
  }
}

// ========================================
// FUNZIONI PER RENDERIZZARE L'INTERFACCIA
// ========================================

/**
 * Renderizza dinamicamente le card Bootstrap per ogni libro nella griglia.
 *
 * BEST PRACTICE:
 * - Separa la logica di rendering dal resto del codice (single responsibility)
 * - Usa template string per HTML dinamico (più leggibile di createElement multipli)
 * - Usa event delegation (un solo listener sul contenitore invece di uno per card)
 *
 * @param {Array} books - Array di oggetti libro ricevuti dall'API
 */
function renderBooks(books) {
  // Salva tutti i libri in una variabile globale per lookup futuri (es. carrello)
  allBooks = books;

  // Recupera il contenitore delle card dal DOM
  const booksRow = document.getElementById("books-row");

  // Se il contenitore non esiste, esci dalla funzione
  if (!booksRow) return;

  // Svuota il contenitore prima di inserire nuove card (evita duplicati)
  booksRow.innerHTML = "";

  // Itera su ogni libro e crea una card per ognuno
  books.forEach((book) => {
    // Crea una colonna Bootstrap per contenere la card
    const col = document.createElement("div");

    // Imposta le classi Bootstrap per il layout responsive:
    // col-12 = larghezza piena su mobile
    // col-sm-6 = 2 colonne su tablet
    // col-md-4 = 3 colonne su desktop
    // col-lg-3 = 4 colonne su schermi grandi
    col.className = "col-12 col-sm-6 col-md-4 col-lg-3";

    // Genera l'HTML della card usando template string
    col.innerHTML = `
      <div class="card h-100 shadow-sm">
        <img src="${book.img}" class="card-img-top" alt="${book.title}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${book.title}</h5>
          <p class="card-text">Prezzo: <strong>€${book.price}</strong></p>
          <div class="mt-auto d-flex gap-2">
            <button class="btn btn-outline-danger discard-btn">Scarta</button>
            <button class="btn btn-success buy-btn">Compra ora</button>
          </div>
        </div>
      </div>
    `;

    // Salva l'ID univoco del libro (ASIN) come attributo data per identificarlo dopo
    col.dataset.bookId = book.asin;

    // Aggiunge la colonna al contenitore principale
    booksRow.appendChild(col);
  });

  // BEST PRACTICE: Event Delegation
  // Rimuovi eventuali duplicati di event listener prima di aggiungerne uno nuovo
  booksRow.removeEventListener("click", handleCardButtons);

  // Aggiungi un singolo event listener al contenitore invece di uno per ogni card
  // Questo migliora le performance e semplifica la gestione degli eventi
  booksRow.addEventListener("click", handleCardButtons);
}

// ========================================
// GESTIONE EVENTI DELLE CARD
// ========================================

/**
 * Gestisce i click sui pulsanti delle card ("Scarta" e "Compra ora").
 * Questa funzione viene chiamata tramite event delegation dal contenitore delle card.
 *
 * BEST PRACTICE:
 * - Event delegation: un solo listener gestisce tutti i click
 * - Usa closest() per trovare il contenitore padre (più robusto)
 *
 * @param {Event} e - Evento click del browser
 */
function handleCardButtons(e) {
  // Controlla se il pulsante cliccato è "Scarta"
  if (e.target.classList.contains("discard-btn")) {
    // Trova la colonna (card) più vicina all'elemento cliccato
    const cardCol = e.target.closest(
      ".col-12, .col-sm-6, .col-md-4, .col-lg-3"
    );

    // Se la colonna esiste, rimuovila dal DOM (fa scomparire la card)
    if (cardCol) cardCol.remove();
  }

  // Controlla se il pulsante cliccato è "Compra ora"
  if (e.target.classList.contains("buy-btn")) {
    // Trova la colonna (card) più vicina all'elemento cliccato
    const cardCol = e.target.closest(
      ".col-12, .col-sm-6, .col-md-4, .col-lg-3"
    );

    if (cardCol) {
      // Recupera l'ID univoco del libro dall'attributo data
      const bookId = cardCol.dataset.bookId;

      // Cerca il libro completo nell'array globale usando l'ID (ASIN)
      const book = allBooks.find((b) => b.asin === bookId);

      // Se il libro esiste, aggiungilo al carrello
      if (book) addToCart(book);
    }
  }
}

// ========================================
// FUNZIONI PER GESTIRE IL CARRELLO
// ========================================

/**
 * Carica il carrello dal localStorage del browser.
 *
 * BEST PRACTICE:
 * - Usa try/catch per gestire errori di parsing JSON (localStorage può essere corrotto)
 * - Restituisce un array vuoto se il carrello non esiste o è invalido
 *
 * @returns {Array} Array di libri nel carrello (vuoto se nessun dato)
 */
function loadCart() {
  try {
    // Recupera i dati del carrello dal localStorage
    const data = localStorage.getItem("cart");

    // Se esistono dati, li converte da JSON a oggetto JavaScript
    // Altrimenti restituisce un array vuoto
    return data ? JSON.parse(data) : [];
  } catch {
    // In caso di errore (es. JSON malformato), restituisce array vuoto
    return [];
  }
}

/**
 * Salva il carrello nel localStorage e aggiorna la visualizzazione.
 *
 * BEST PRACTICE:
 * - Centralizza il salvataggio in un'unica funzione (DRY: Don't Repeat Yourself)
 * - Chiama automaticamente renderCart() per mantenere UI sincronizzata
 */
function saveCart() {
  // Converte il carrello in JSON e lo salva nel localStorage
  localStorage.setItem("cart", JSON.stringify(cart));

  // Aggiorna la visualizzazione del carrello nella pagina
  renderCart();
}

/**
 * Aggiunge un libro al carrello.
 *
 * BEST PRACTICE:
 * - Controlla se il libro esiste già nel carrello (evita duplicati)
 * - Salva l'intero oggetto libro per avere tutti i dettagli disponibili
 *
 * @param {Object} book - Oggetto libro da aggiungere al carrello
 */
function addToCart(book) {
  // Verifica se il libro è già presente nel carrello (confronta per ASIN)
  if (!cart.some((item) => item.asin === book.asin)) {
    // Aggiunge l'intero oggetto libro all'array del carrello
    cart.push(book);

    // Salva il carrello aggiornato nel localStorage
    saveCart();
  }
}

/**
 * Renderizza la lista dei libri nel carrello nella sidebar laterale.
 *
 * BEST PRACTICE:
 * - Mostra un messaggio quando il carrello è vuoto (migliore UX)
 * - Usa template string per generare HTML dinamico
 * - Usa operatori di coalescenza (?? o ||) per valori di default
 * - Event delegation per gestire i pulsanti "Rimuovi"
 */
function renderCart() {
  // Recupera il contenitore del carrello dal DOM
  const cartSection = document.getElementById("cart-section");

  // Se non esiste, esci dalla funzione
  if (!cartSection) return;

  // Se il carrello è vuoto, mostra un messaggio
  if (cart.length === 0) {
    cartSection.innerHTML = "<h4>Carrello vuoto</h4>";
    return;
  }

  // Genera l'HTML del carrello con tutti i libri
  cartSection.innerHTML = `
    <h4>Carrello</h4>
    <ul class="list-group">
      ${cart
        .map(
          (item) =>
            // Per ogni libro nel carrello, crea un elemento della lista
            `<li class="list-group-item d-flex flex-column align-items-start">
              <span><strong>${item.title || ""}</strong></span>
              <span>Prezzo: €${
                item.price !== undefined ? item.price : ""
              }</span>
              <span class="text-muted small">Codice: ${item.asin || ""}</span>
              <button class="btn btn-sm btn-danger mt-2 remove-from-cart-btn" data-asin="${
                item.asin
              }">Rimuovi</button>
            </li>`
        )
        .join("")}
    </ul>
  `;

  // BEST PRACTICE: Event Delegation
  // Recupera la lista del carrello
  const listGroup = cartSection.querySelector(".list-group");

  // Clona la lista per rimuovere eventuali event listener duplicati
  const newListGroup = listGroup.cloneNode(true);

  // Sostituisce la vecchia lista con quella nuova
  listGroup.replaceWith(newListGroup);

  // Aggiunge un event listener per gestire i click sui pulsanti "Rimuovi"
  newListGroup.addEventListener("click", function (e) {
    // Controlla se il pulsante cliccato è "Rimuovi"
    if (e.target.classList.contains("remove-from-cart-btn")) {
      // Recupera l'ASIN del libro dall'attributo data
      const asin = e.target.getAttribute("data-asin");

      // Rimuove il libro dal carrello
      removeFromCart(asin);
    }
  });
}

/**
 * Rimuove un libro dal carrello dato il suo codice ASIN.
 *
 * BEST PRACTICE:
 * - Usa filter() invece di splice() per immutabilità (più sicuro)
 * - Chiama automaticamente saveCart() per sincronizzare localStorage e UI
 *
 * @param {string} asin - Codice ASIN univoco del libro da rimuovere
 */
function removeFromCart(asin) {
  // Filtra il carrello mantenendo solo i libri con ASIN diverso da quello da rimuovere
  cart = cart.filter((item) => item.asin !== asin);

  // Salva il carrello aggiornato nel localStorage e aggiorna la UI
  saveCart();
}

// ========================================
// INIZIALIZZAZIONE DELL'APPLICAZIONE
// ========================================

/**
 * Funzione principale che inizializza l'applicazione.
 * Viene chiamata quando il DOM è completamente caricato.
 *
 * BEST PRACTICE:
 * - Centralizza la logica di inizializzazione in un'unica funzione
 * - Gestisce sia il caso di successo che quello di errore
 * - Mostra messaggi d'errore user-friendly
 */
async function initLibrary() {
  // Effettua la richiesta per recuperare i libri dall'API
  const books = await fetchBooks();

  // Se la richiesta ha avuto successo (books non è null)
  if (books) {
    // Renderizza tutte le card dei libri nella griglia
    renderBooks(books);

    // Renderizza il carrello (anche se vuoto, per mostrare il messaggio)
    renderCart();
  } else {
    // Se la richiesta è fallita, mostra un messaggio d'errore all'utente
    const booksRow = document.getElementById("books-row");

    if (booksRow) {
      // Inserisce un alert Bootstrap con il messaggio di errore
      booksRow.innerHTML =
        '<div class="col-12"><div class="alert alert-danger">Errore nel caricamento dei libri. Riprova più tardi.</div></div>';
    }
  }
}

// ========================================
// AVVIO DELL'APPLICAZIONE
// ========================================

/**
 * Avvia l'applicazione quando il DOM è completamente caricato.
 *
 * BEST PRACTICE:
 * - Usa DOMContentLoaded invece di window.onload (più veloce)
 * - Garantisce che tutti gli elementi HTML siano disponibili prima di manipolarli
 */
window.addEventListener("DOMContentLoaded", initLibrary);
