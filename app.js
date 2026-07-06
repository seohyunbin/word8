const STORAGE_KEY = "vocat.wordbooks.v3";

const homeView = document.getElementById("homeView");
const booksView = document.getElementById("booksView");
const addView = document.getElementById("addView");
const settingsView = document.getElementById("settingsView");
const detailView = document.getElementById("detailView");
const bookList = document.getElementById("bookList");
const booksEmptyState = document.getElementById("booksEmptyState");
const bookTemplate = document.getElementById("bookTemplate");
const wordTemplate = document.getElementById("wordTemplate");
const bookForm = document.getElementById("bookForm");
const bookKindInputs = document.querySelectorAll("input[name='bookKind']");
const bookNameInput = document.getElementById("bookNameInput");
const bookLanguageInput = document.getElementById("bookLanguageInput");
const detailTitle = document.getElementById("detailTitle");
const wordList = document.getElementById("wordList");
const wordEmptyState = document.getElementById("wordEmptyState");
const searchPanel = document.getElementById("searchPanel");
const searchToggleBtn = document.getElementById("searchToggleBtn");
const wordSearchInput = document.getElementById("wordSearchInput");
const addWordBtn = document.getElementById("addWordBtn");
const bookMenu = document.getElementById("bookMenu");
const wordModal = document.getElementById("wordModal");
const wordModalTitle = document.getElementById("wordModalTitle");
const closeWordModalBtn = document.getElementById("closeWordModalBtn");
const wordForm = document.getElementById("wordForm");
const wordTermInput = document.getElementById("wordTermInput");
const wordMeaningInput = document.getElementById("wordMeaningInput");
const wordNoteInput = document.getElementById("wordNoteInput");

const viewMap = {
  home: homeView,
  books: booksView,
  add: addView,
  settings: settingsView,
  detail: detailView,
};

let books = loadBooks();
let activeBookId = null;
let editingBookId = null;
let editingWordId = null;
let menuTargetId = null;
let menuTargetButton = null;
let searchOpen = false;
let searchQuery = "";

history.replaceState({ view: "home" }, "", location.pathname + location.search);

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeWord(word) {
  return {
    id: word?.id || uid(),
    term: String(word?.term || ""),
    meaning: String(word?.meaning || ""),
    note: String(word?.note || ""),
    createdAt: word?.createdAt || Date.now(),
    updatedAt: word?.updatedAt || Date.now(),
  };
}

function normalizeBook(book) {
  const words = Array.isArray(book?.words) ? book.words.map(normalizeWord) : [];
  return {
    id: book?.id || uid(),
    name: String(book?.name || ""),
    language: String(book?.language || ""),
    kind: book?.kind === "expression" ? "expression" : "word",
    words,
    createdAt: book?.createdAt || Date.now(),
    updatedAt: book?.updatedAt || Date.now(),
  };
}

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeBook) : [];
  } catch {
    return [];
  }
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

function setActiveView(viewName, options = {}) {
  for (const [name, node] of Object.entries(viewMap)) {
    node.classList.toggle("hidden", name !== viewName);
  }
  if (!options.keepSearch) {
    closeBookMenu();
    closeWordModal();
  }
  if (!options.skipHistory) {
    history.pushState({ view: viewName, bookId: options.bookId || null }, "", location.pathname + location.search);
  }
}

function openHome() {
  activeBookId = null;
  setActiveView("home");
}

function openBooks() {
  renderBooks();
  setActiveView("books");
}

function openAddBook() {
  editingBookId = null;
  bookForm.reset();
  bookForm.querySelector("button[type='submit']").textContent = "저장";
  setBookKind("word");
  setActiveView("add");
  bookNameInput.focus();
}

function openSettings() {
  setActiveView("settings");
}

function openBookDetail(id) {
  const book = books.find((item) => item.id === id);
  if (!book) return;
  activeBookId = id;
  detailTitle.textContent = book.name;
  searchQuery = "";
  searchOpen = false;
  wordSearchInput.value = "";
  searchPanel.classList.add("hidden");
  renderWords();
  setActiveView("detail", { bookId: id });
}

function filteredWords(book) {
  const query = normalizeText(searchQuery);
  const source = Array.isArray(book.words) ? book.words : [];
  return source
    .filter((word) => {
      if (!query) return true;
      return [word.term, word.meaning, word.note].some((field) => normalizeText(field).includes(query));
    })
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function renderBooks() {
  bookList.innerHTML = "";

  if (books.length === 0) {
    booksEmptyState.classList.remove("hidden");
    return;
  }

  booksEmptyState.classList.add("hidden");

  for (const book of books) {
    const item = bookTemplate.content.firstElementChild.cloneNode(true);
    item.dataset.id = book.id;
    item.classList.toggle("is-expression-kind", (book.kind || "word") === "expression");
    item.querySelector(".book-name").textContent = book.name;
    item.querySelector(".book-language").textContent = book.language;
    item.querySelector(".book-count").textContent = `${book.words.length}개`;

    item.querySelector(".book-main").addEventListener("click", () => openBookDetail(book.id));
    item.querySelector(".more-button").addEventListener("click", (event) => {
      event.stopPropagation();
      toggleBookMenu(book.id, event.currentTarget);
    });

    bookList.appendChild(item);
  }
}

function renderWords() {
  wordList.innerHTML = "";
  const book = books.find((item) => item.id === activeBookId);
  if (!book) {
    wordEmptyState.textContent = "단어장을 찾을 수 없어요.";
    wordEmptyState.classList.remove("hidden");
    return;
  }

  const visibleWords = filteredWords(book);
  if (book.words.length === 0) {
    wordEmptyState.textContent = "아직 단어가 없어요.";
    wordEmptyState.classList.remove("hidden");
    return;
  }

  if (visibleWords.length === 0) {
    wordEmptyState.textContent = "검색 결과가 없어요.";
    wordEmptyState.classList.remove("hidden");
    return;
  }

  wordEmptyState.classList.add("hidden");

  for (const word of visibleWords) {
    const item = wordTemplate.content.firstElementChild.cloneNode(true);
    item.classList.toggle("is-word-kind", (book.kind || "word") === "word");
    item.classList.toggle("is-expression-kind", (book.kind || "word") === "expression");
    item.classList.toggle("has-note", Boolean(String(word.note || "").trim()));
    item.querySelector(".word-term").textContent = word.term;
    item.querySelector(".word-meaning").textContent = word.meaning;
    item.querySelector(".word-note").textContent = word.note;
    wordList.appendChild(item);
  }
}

function getSelectedBookKind() {
  return document.querySelector("input[name='bookKind']:checked")?.value || "word";
}

function setBookKind(kind) {
  bookKindInputs.forEach((input) => {
    input.checked = input.value === kind;
  });
}

function toggleBookMenu(bookId, button) {
  const isOpen = !bookMenu.classList.contains("hidden") && menuTargetId === bookId;

  if (isOpen) {
    closeBookMenu();
    return;
  }

  menuTargetId = bookId;
  menuTargetButton = button;
  bookMenu.classList.remove("hidden");

  requestAnimationFrame(() => {
    if (!menuTargetButton) return;
    const rect = menuTargetButton.getBoundingClientRect();
    const menuWidth = bookMenu.offsetWidth;
    const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
    const top = Math.min(window.innerHeight - 12, rect.bottom + 8);
    bookMenu.style.left = `${left}px`;
    bookMenu.style.top = `${top}px`;
  });
}

function closeBookMenu() {
  bookMenu.classList.add("hidden");
  menuTargetId = null;
  menuTargetButton = null;
}

function openWordModal(mode = "add", word = null) {
  editingWordId = word?.id || null;
  wordModalTitle.textContent = mode === "edit" ? "단어 수정" : "단어 추가";
  wordForm.reset();
  if (word) {
    wordTermInput.value = word.term || "";
    wordMeaningInput.value = word.meaning || "";
    wordNoteInput.value = word.note || "";
  }
  wordModal.classList.remove("hidden");
  wordModal.setAttribute("aria-hidden", "false");
  setTimeout(() => wordTermInput.focus(), 0);
}

function closeWordModal() {
  wordModal.classList.add("hidden");
  wordModal.setAttribute("aria-hidden", "true");
  editingWordId = null;
}

function createBook(name, language) {
  books.unshift({
    id: uid(),
    name,
    language,
    kind: getSelectedBookKind(),
    words: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  saveBooks();
}

function updateBook(id, nextName, nextLanguage) {
  books = books.map((book) =>
    book.id === id
      ? {
          ...book,
          name: nextName,
          language: nextLanguage,
          kind: getSelectedBookKind(),
          updatedAt: Date.now(),
        }
      : book,
  );
  saveBooks();
}

function removeBook(id) {
  const target = books.find((book) => book.id === id);
  if (!target) return;
  if (!confirm(`"${target.name}" 단어장을 삭제할까요?`)) return;
  books = books.filter((book) => book.id !== id);
  saveBooks();
  renderBooks();
  openBooks();
}

function saveWord() {
  const book = books.find((item) => item.id === activeBookId);
  if (!book) return;

  const term = wordTermInput.value.trim();
  const meaning = wordMeaningInput.value.trim();
  const note = wordNoteInput.value.trim();

  if (!term || !meaning) return;

  if (editingWordId) {
    book.words = book.words.map((word) =>
      word.id === editingWordId
        ? {
            ...word,
            term,
            meaning,
            note,
            updatedAt: Date.now(),
          }
        : word,
    );
  } else {
    book.words.unshift({
      id: uid(),
      term,
      meaning,
      note,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  book.updatedAt = Date.now();
  saveBooks();
  renderBooks();
  renderWords();
  closeWordModal();
}

document.querySelectorAll("[data-open-view]").forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.openView;
    if (view === "books") openBooks();
    if (view === "add") openAddBook();
    if (view === "settings") openSettings();
  });
});

window.addEventListener("popstate", (event) => {
  const state = event.state || { view: "home" };
  closeBookMenu();
  closeWordModal();

  if (state.view === "books") {
    activeBookId = null;
    renderBooks();
    setActiveView("books", { skipHistory: true });
    return;
  }

  if (state.view === "add") {
    activeBookId = null;
    setActiveView("add", { skipHistory: true });
    return;
  }

  if (state.view === "settings") {
    activeBookId = null;
    setActiveView("settings", { skipHistory: true });
    return;
  }

  if (state.view === "detail" && state.bookId) {
    activeBookId = state.bookId;
    const book = books.find((item) => item.id === activeBookId);
    if (book) {
      detailTitle.textContent = book.name;
      searchQuery = "";
      searchOpen = false;
      wordSearchInput.value = "";
      searchPanel.classList.add("hidden");
      renderWords();
      setActiveView("detail", { skipHistory: true });
    } else {
      activeBookId = null;
      setActiveView("books", { skipHistory: true });
      renderBooks();
    }
    return;
  }

  activeBookId = null;
  setActiveView("home", { skipHistory: true });
});

document.querySelectorAll("[data-go-home]").forEach((button) => {
  button.addEventListener("click", openHome);
});

bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = bookNameInput.value.trim();
  const language = bookLanguageInput.value.trim();
  if (!name || !language) return;

  if (editingBookId) {
    updateBook(editingBookId, name, language);
    editingBookId = null;
  } else {
    createBook(name, language);
  }

  bookForm.reset();
  renderBooks();
  openBooks();
});

bookMenu.addEventListener("click", (event) => {
  const action = event.target?.dataset?.menuAction;
  if (!action || !menuTargetId) return;

  const targetBook = books.find((book) => book.id === menuTargetId);
  if (!targetBook) return;

  if (action === "edit") {
    editingBookId = targetBook.id;
    bookNameInput.value = targetBook.name;
    bookLanguageInput.value = targetBook.language;
    setBookKind(targetBook.kind || "word");
    bookForm.querySelector("button[type='submit']").textContent = "수정 저장";
    closeBookMenu();
    setActiveView("add");
    return;
  }

  if (action === "delete") {
    closeBookMenu();
    removeBook(targetBook.id);
  }
});

searchToggleBtn.addEventListener("click", () => {
  searchOpen = !searchOpen;
  searchPanel.classList.toggle("hidden", !searchOpen);
  if (searchOpen) {
    wordSearchInput.focus();
  } else {
    searchQuery = "";
    wordSearchInput.value = "";
    renderWords();
  }
});

wordSearchInput.addEventListener("input", () => {
  searchQuery = wordSearchInput.value;
  renderWords();
});

addWordBtn.addEventListener("click", () => {
  if (!activeBookId) return;
  openWordModal("add");
});

closeWordModalBtn.addEventListener("click", closeWordModal);

wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveWord();
});

wordModal.addEventListener("click", (event) => {
  if (event.target === wordModal) {
    closeWordModal();
  }
});

document.addEventListener("click", (event) => {
  if (!bookMenu.contains(event.target) && !event.target.closest(".more-button")) {
    closeBookMenu();
  }
});

window.addEventListener("scroll", closeBookMenu, { passive: true });
window.addEventListener("resize", closeBookMenu);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeBookMenu();
    closeWordModal();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

renderBooks();
