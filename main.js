// --- Helper Function to Generate Unique ID ---
function generateId() {
    return new Date().getTime();
}

// --- Local Storage Key ---
const STORAGE_KEY = 'books';

// --- Load Books from Local Storage ---
function loadBooks() {
    const storedBooks = localStorage.getItem(STORAGE_KEY);
    return storedBooks ? JSON.parse(storedBooks) : [];
}

// --- Save Books to Local Storage ---
function saveBooks(books) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

// --- DOM Elements ---
const searchInput = document.getElementById('searchBookTitle');
const searchForm = document.getElementById('searchBook');
const resetSearchButton = document.getElementById('resetSearchButton');
const incompleteBookList = document.getElementById('incompleteBookList');
const completeBookList = document.getElementById('completeBookList');
const addBookButton = document.getElementById('addBookButton'); // Tombol tambah buku di header

// --- Modal Elements ---
const modal = document.getElementById('addEditBookModal');
const modalCloseButton = document.getElementById('closeModalButton');
const modalTitle = document.getElementById('modalTitle'); // Judul modal
const bookForm = document.getElementById('bookForm');
const bookFormTitleInput = document.getElementById('bookFormTitle');
const bookFormAuthorInput = document.getElementById('bookFormAuthor');
const bookFormYearInput = document.getElementById('bookFormYear');
const bookFormIsCompleteCheckbox = document.getElementById('bookFormIsComplete');
const bookFormCoverInput = document.getElementById('bookFormCover');
const coverPreview = document.getElementById('coverPreview');
const bookFormSubmitButton = document.getElementById('bookFormSubmit');

let editingBookId = null;

// --- Functions for Modal ---
function openModal() {
    modal.style.display = 'flex';
    document.body.classList.add('modal-open');
}

function closeModal() {
    modal.style.display = 'none';
    document.body.classList.remove('modal-open');
    resetForm(); // Reset form saat modal ditutup
}

// --- Populate Form for Editing ---
function openEditForm(id) {
    editingBookId = id;
    const books = loadBooks();
    const bookToEdit = books.find(book => book.id === id);

    if (bookToEdit) {
        modalTitle.textContent = 'Edit Buku'; // Ubah judul modal
        bookFormTitleInput.value = bookToEdit.title;
        bookFormAuthorInput.value = bookToEdit.author;
        bookFormYearInput.value = bookToEdit.year;
        bookFormIsCompleteCheckbox.checked = bookToEdit.isComplete;

        coverPreview.innerHTML = bookToEdit.coverImageUrl
            ? `<img src="${bookToEdit.coverImageUrl}" alt="Cover Saat Ini">`
            : '<p>Tidak ada gambar sampul.</p>'; // Tampilkan pesan jika tidak ada gambar

        bookFormSubmitButton.textContent = 'Simpan Perubahan';
        openModal();
    }
}

// --- Reset Form and Editing State ---
function resetForm() {
    bookForm.reset();
    editingBookId = null;
    modalTitle.textContent = 'Tambah Buku Baru'; // Kembalikan judul modal
    bookFormSubmitButton.textContent = 'Tambahkan Buku ke Rak'; // Kembalikan teks tombol submit
    coverPreview.innerHTML = ''; // Kosongkan preview gambar
    const formErrorMessages = bookForm.querySelectorAll('.error-message');
    formErrorMessages.forEach(msg => msg.remove());
}

// --- Render Books to the UI ---
function renderBooks(booksToRender = null) {
    const books = booksToRender !== null ? booksToRender : loadBooks();

    incompleteBookList.innerHTML = '';
    completeBookList.innerHTML = '';

    if (books.length === 0) {
        incompleteBookList.innerHTML = '<p>Belum ada buku yang ditambahkan.</p>';
        completeBookList.innerHTML = '<p>Belum ada buku yang selesai dibaca.</p>';
        return;
    }

    books.forEach(book => {
        const bookElement = createBookElement(book);
        if (book.isComplete) {
            completeBookList.appendChild(bookElement);
        } else {
            incompleteBookList.appendChild(bookElement);
        }
    });
}

// --- Create a Book Element ---
function createBookElement(book) {
    const bookItem = document.createElement('div');
    bookItem.setAttribute('data-bookid', book.id);
    bookItem.setAttribute('data-testid', 'bookItem');
    bookItem.classList.add('book-item');

    const coverImageHtml = book.coverImageUrl
        ? `<img src="${book.coverImageUrl}" alt="Cover Buku ${book.title}" class="book-cover">`
        : '<div class="book-cover placeholder">No Cover</div>';

    bookItem.innerHTML = `
        ${coverImageHtml}
        <div class="book-details">
            <h3 data-testid="bookItemTitle">${book.title}</h3>
            <p data-testid="bookItemAuthor">Penulis: ${book.author}</p>
            <p data-testid="bookItemYear">Tahun: ${book.year}</p>
        </div>
        <div class="book-actions">
            <button data-testid="bookItemIsCompleteButton" class="btn btn-sm ${book.isComplete ? 'btn-secondary' : 'btn-accent'}">${book.isComplete ? 'Baca Lagi' : 'Selesai'}</button>
            <button data-testid="bookItemDeleteButton" class="btn btn-sm btn-danger">Hapus</button>
            <button data-testid="bookItemEditButton" class="btn btn-sm btn-warning">Edit</button>
        </div>
    `;

    // Event Listeners for Book Actions
    bookItem.querySelector('[data-testid="bookItemIsCompleteButton"]').addEventListener('click', () => toggleCompleteBook(book.id));
    bookItem.querySelector('[data-testid="bookItemDeleteButton"]').addEventListener('click', () => deleteBook(book.id));
    bookItem.querySelector('[data-testid="bookItemEditButton"]').addEventListener('click', () => openEditForm(book.id));

    return bookItem;
}

// --- Handle Form Submission (Add/Edit Book) ---
bookForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = bookFormTitleInput.value.trim();
    const author = bookFormAuthorInput.value.trim();
    const year = parseInt(bookFormYearInput.value);
    const isComplete = bookFormIsCompleteCheckbox.checked;
    const coverFile = bookFormCoverInput.files[0];

    // Basic validation
    const currentYear = new Date().getFullYear();
    if (!title || !author || isNaN(year) || year < 1000 || year > currentYear + 5) {
        displayFormError('Mohon lengkapi semua field dengan benar (Judul, Penulis, Tahun antara 1000-sekarang+5).');
        return;
    }

    let books = loadBooks();
    let currentCoverImageUrl = null;

    if (editingBookId !== null) {
        const bookToEdit = books.find(book => book.id === editingBookId);
        if (bookToEdit) {
            currentCoverImageUrl = bookToEdit.coverImageUrl;
        }
    }

    if (coverFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const coverImageUrl = e.target.result;
            processBookSubmission(books, title, author, year, isComplete, coverImageUrl);
        }
        reader.readAsDataURL(coverFile);
    } else {
        processBookSubmission(books, title, author, year, isComplete, currentCoverImageUrl);
    }
});

function processBookSubmission(books, title, author, year, isComplete, coverImageUrl) {
    if (editingBookId !== null) {
        const bookIndex = books.findIndex(book => book.id === editingBookId);
        if (bookIndex !== -1) {
            books[bookIndex] = {
                id: editingBookId,
                title,
                author,
                year,
                isComplete,
                coverImageUrl: coverImageUrl
            };
        }
    } else {
        const newBook = {
            id: generateId(),
            title,
            author,
            year,
            isComplete,
            coverImageUrl: coverImageUrl
        };
        books.push(newBook);
    }

    saveBooks(books);
    renderBooks();
    closeModal();
}

function displayFormError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.classList.add('error-message');
    errorDiv.textContent = message;
    bookForm.insertBefore(errorDiv, bookFormSubmitButton);
}

// --- Toggle Book Completion ---
function toggleCompleteBook(id) {
    const books = loadBooks();
    const bookIndex = books.findIndex(book => book.id === id);

    if (bookIndex !== -1) {
        books[bookIndex].isComplete = !books[bookIndex].isComplete;
        saveBooks(books);
        renderBooks();
    }
}

// --- Delete Book ---
function deleteBook(id) {
    if (!confirm('Yakin ingin menghapus buku ini?')) return;

    const books = loadBooks();
    const updatedBooks = books.filter(book => book.id !== id);
    saveBooks(updatedBooks);
    renderBooks();
}

// --- Search Book ---
searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const searchTerm = searchInput.value.trim().toLowerCase();

    if (searchTerm === '') {
        renderBooks();
        return;
    }

    const allBooks = loadBooks();
    const filteredBooks = allBooks.filter(book =>
        book.title.toLowerCase().includes(searchTerm) ||
        book.author.toLowerCase().includes(searchTerm)
    );

    renderBooks(filteredBooks);
});

// --- Reset Search ---
resetSearchButton.addEventListener('click', () => {
    searchInput.value = '';
    renderBooks();
});

// --- Initial Load ---
document.addEventListener('DOMContentLoaded', () => {
    renderBooks();

    addBookButton.addEventListener('click', () => {
        resetForm();
        openModal();
    });

    modalCloseButton.addEventListener('click', closeModal);

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });

    bookFormCoverInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                coverPreview.innerHTML = `<img src="${e.target.result}" alt="Cover Preview">`;
            }
            reader.readAsDataURL(file);
        } else {
            coverPreview.innerHTML = '<p>Tidak ada gambar sampul.</p>';
        }
    });
});