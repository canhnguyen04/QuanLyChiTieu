// ===== LOCAL TRANSACTION UI (account-scoped until cloud sync is enabled) =====
const balance = document.getElementById('balance');
const money_plus = document.getElementById('money-plus');
const money_minus = document.getElementById('money-minus');
const list = document.getElementById('list');
const form = document.getElementById('form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');

let activeUserId = null;
let transactions = [];
let quickNotes = [];

function accountStorageKey(collection) {
  if (!activeUserId) {
    throw new Error('You must be signed in before saving account data.');
  }
  return `qlct.v1.${activeUserId}.${collection}`;
}

function readAccountCollection(collection) {
  const rawData = localStorage.getItem(accountStorageKey(collection));
  if (rawData === null) {
    return [];
  }

  const data = JSON.parse(rawData);
  if (!Array.isArray(data)) {
    throw new Error(`Local ${collection} data is not a valid list.`);
  }
  return data;
}

document.addEventListener('app:auth-state', (event) => {
  const userId = event.detail?.userId;
  activeUserId = typeof userId === 'string' ? userId : null;

  try {
    transactions = activeUserId ? readAccountCollection('transactions') : [];
    quickNotes = activeUserId ? readAccountCollection('quick-notes') : [];
    init();
    displayQuickNotes();
    document.dispatchEvent(new CustomEvent('app:local-state-ready'));
  } catch (error) {
    activeUserId = null;
    transactions = [];
    quickNotes = [];
    init();
    displayQuickNotes();
    document.dispatchEvent(new CustomEvent('app:local-state-error', {
      detail: {
        message: error instanceof Error ? error.message : 'Không thể đọc dữ liệu trên thiết bị.'
      }
    }));
  }
});

// Biến để lưu ID ghi chú đang chỉnh sửa
let editingNoteId = null;

// Biến để lưu ID đang chỉnh sửa
let editingId = null;

// Biến để track xem có hiển thị tất cả không
let showAll = false;

// Biến để lưu tháng hiện tại đang xem
let currentViewMonth = new Date().getMonth();
let currentViewYear = new Date().getFullYear();

// 1.1. Thêm format số tiền khi blur (bấm ra ngoài input)
amount.addEventListener('blur', (e) => {
  // Lấy giá trị và xóa tất cả dấu phẩy cũ
  let value = e.target.value.replace(/,/g, '').trim();
  
  // Nếu có giá trị và là số thì format
  if (value && !isNaN(value) && value !== '') {
    // Format thủ công bằng regex để không mất số
    const formatted = value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    e.target.value = formatted;
  }
  // Nếu không phải số hoặc rỗng, giữ nguyên (không làm gì)
});

// Xóa format khi focus (bấm vào input) để dễ chỉnh sửa
amount.addEventListener('focus', (e) => {
  let value = e.target.value.replace(/,/g, '');
  if (value) {
    e.target.value = value;
  }
});

// 2. Hàm thêm giao dịch mới
function addTransaction(e) {
  e.preventDefault(); // Chặn việc load lại trang của form

  if (text.value.trim() === '' || amount.value.trim() === '') {
    alert('Vui lòng nhập đầy đủ nội dung và số tiền');
  } else {
    // Lấy loại giao dịch từ nút radio
    const type = document.querySelector('input[name="type"]:checked').value;
    
    // Xóa dấu phẩy trước khi lưu
    const cleanAmount = amount.value.replace(/,/g, '');
    
    // Chuyển đổi số tiền: nếu là chi tiêu thì nhân với -1
    const finalAmount = type === 'expense' ? -Math.abs(+cleanAmount) : Math.abs(+cleanAmount);
    
    // Nếu đang chỉnh sửa
    if (editingId !== null) {
      // Tìm và cập nhật giao dịch
      const index = transactions.findIndex(t => t.id === editingId);
      if (index !== -1) {
        transactions[index].text = text.value;
        transactions[index].amount = finalAmount;
      }
      editingId = null;
      document.querySelector('.btn').textContent = 'Thêm Giao Dịch';
    } else {
      // Thêm giao dịch mới
      const transaction = {
        id: generateID(),
        text: text.value,
        amount: finalAmount,
        date: new Date().toISOString() // Thêm ngày giờ
      };
      transactions.push(transaction);
    }

    updateLocalStorage();
    init();

    // Xóa trắng ô nhập liệu sau khi thêm
    text.value = '';
    amount.value = '';
    
    // Reset về mặc định là "Thu Nhập"
    document.querySelector('input[name="type"][value="income"]').checked = true;
  }
}

// 3. Hàm tạo ID ngẫu nhiên
function generateID() {
  if (typeof window.generateUUIDv7 !== 'function') {
    throw new Error('UUID generator is unavailable.');
  }
  return window.generateUUIDv7();
}

// 4. Hàm hiển thị giao dịch lên màn hình (DOM)
function addTransactionDOM(transaction) {
  // Xác định dấu + hay -
  const sign = transaction.amount < 0 ? '-' : '+';
  
  const item = document.createElement('li');

  // Thêm class 'plus' hoặc 'minus' dựa trên giá trị
  item.classList.add(transaction.amount < 0 ? 'minus' : 'plus');

  // Định dạng số tiền có dấu phẩy (ví dụ: 100,000)
  const formattedAmount = Math.abs(transaction.amount).toLocaleString('vi-VN');
  
  // Format ngày giờ theo timezone Việt Nam (UTC+7)
  const date = transaction.date ? new Date(transaction.date) : new Date();
  
  // Chuyển sang giờ Việt Nam
  const vnDate = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
  
  const dateStr = `${vnDate.getDate().toString().padStart(2, '0')}/${(vnDate.getMonth() + 1).toString().padStart(2, '0')}/${vnDate.getFullYear()}`;
  const timeStr = `${vnDate.getHours().toString().padStart(2, '0')}:${vnDate.getMinutes().toString().padStart(2, '0')}`;

  item.innerHTML = `
    <div class="transaction-content">
      <div class="transaction-text"></div>
      <div class="transaction-date">${dateStr} ${timeStr}</div>
    </div>
    <span class="transaction-amount">${sign}${formattedAmount} đ</span>
    <button type="button" class="edit-btn" data-action="edit">✏️</button>
    <button type="button" class="delete-btn" data-action="delete">x</button>
  `;

  item.dataset.transactionId = String(transaction.id);
  item.querySelector('.transaction-text').textContent = transaction.text;
  list.appendChild(item);
}

// 5. Hàm cập nhật số dư, tổng thu, tổng chi
function updateValues() {
  const amounts = transactions.map(transaction => transaction.amount);

  // Tính tổng số dư
  const total = amounts.reduce((acc, item) => (acc += item), 0);

  // Tính tổng thu (số dương)
  const income = amounts
    .filter(item => item > 0)
    .reduce((acc, item) => (acc += item), 0);

  // Tính tổng chi (số âm)
  const expense = (
    amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) *
    -1
  );

  // Cập nhật lên màn hình
  balance.innerText = `${total.toLocaleString('vi-VN')} đ`;
  money_plus.innerText = `+${income.toLocaleString('vi-VN')} đ`;
  money_minus.innerText = `-${expense.toLocaleString('vi-VN')} đ`;
}

// 6. Hàm xóa giao dịch
function removeTransaction(id) {
  if (confirm('Bạn có chắc muốn xóa giao dịch này?')) {
    transactions = transactions.filter(transaction => transaction.id !== id);
    updateLocalStorage();
    init();
  }
}

// 6.1. Hàm sửa giao dịch
function editTransaction(id) {
  const transaction = transactions.find(t => t.id === id);
  if (transaction) {
    // Điền thông tin vào form
    text.value = transaction.text;
    amount.value = Math.abs(transaction.amount).toLocaleString('en-US');
    
    // Chọn đúng loại giao dịch
    const type = transaction.amount < 0 ? 'expense' : 'income';
    document.querySelector(`input[name="type"][value="${type}"]`).checked = true;
    
    // Lưu ID đang chỉnh sửa
    editingId = id;
    
    // Đổi text nút
    document.querySelector('.btn').textContent = 'Cập Nhật';
    
    // Scroll lên form
    form.scrollIntoView({ behavior: 'smooth' });
  }
}

// 7. Hàm lưu vào LocalStorage
function updateLocalStorage() {
  localStorage.setItem(accountStorageKey('transactions'), JSON.stringify(transactions));
}

// 8. Hàm khởi chạy ứng dụng
function init() {
  list.innerHTML = '';
  
  // Tạo dropdown tháng
  populateMonthSelect();
  
  // Lọc giao dịch theo tháng đang xem
  const filteredTransactions = transactions.filter(t => {
    if (!t.date) return false;
    const d = new Date(t.date);
    // Chuyển sang timezone Việt Nam để so sánh tháng
    const vnDate = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return vnDate.getMonth() === currentViewMonth && vnDate.getFullYear() === currentViewYear;
  });
  
  // Sắp xếp giao dịch mới nhất lên đầu
  const sortedTransactions = [...filteredTransactions].sort((a, b) => 
    new Date(b.date) - new Date(a.date)
  );
  
  // Chỉ hiển thị 5 giao dịch gần nhất nếu chưa bấm "Xem tất cả"
  const displayTransactions = showAll ? sortedTransactions : sortedTransactions.slice(0, 5);
  
  displayTransactions.forEach(addTransactionDOM);
  updateValues();
  updateMonthSummary(filteredTransactions);
  
  // Hiển thị/ẩn nút "Xem tất cả"
  const showMoreContainer = document.getElementById('show-more-container');
  const showMoreBtn = document.getElementById('show-more-btn');
  
  if (filteredTransactions.length > 5) {
    showMoreContainer.style.display = 'block';
    showMoreBtn.textContent = showAll ? 'Thu gọn' : `Xem tất cả (${filteredTransactions.length - 5} giao dịch)`;
  } else {
    showMoreContainer.style.display = 'none';
  }
}

// Tạo dropdown chọn tháng
function populateMonthSelect() {
  const select = document.getElementById('month-select');
  select.innerHTML = '';
  
  // Lấy tháng đầu tiên và cuối cùng có giao dịch
  const now = new Date();
  const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
  
  const months = [];
  let currentDate = new Date(now.getFullYear(), now.getMonth(), 1);
  
  // Tạo list 12 tháng gần nhất
  for (let i = 0; i < 12; i++) {
    months.unshift(new Date(currentDate));
    currentDate.setMonth(currentDate.getMonth() - 1);
  }
  
  months.forEach(date => {
    const option = document.createElement('option');
    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
                        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
    option.value = `${date.getFullYear()}-${date.getMonth()}`;
    option.textContent = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
    if (date.getMonth() === currentViewMonth && date.getFullYear() === currentViewYear) {
      option.selected = true;
    }
    select.appendChild(option);
  });
}

// Cập nhật tổng kết tháng
function updateMonthSummary(monthTransactions) {
  const summary = document.getElementById('month-summary');
  
  if (monthTransactions.length === 0) {
    summary.style.display = 'none';
    return;
  }
  
  summary.style.display = 'block';
  
  const income = monthTransactions
    .filter(t => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);
    
  const expense = Math.abs(monthTransactions
    .filter(t => t.amount < 0)
    .reduce((sum, t) => sum + t.amount, 0));
    
  const balance = income - expense;
  
  document.getElementById('month-income').textContent = `+${income.toLocaleString('vi-VN')} đ`;
  document.getElementById('month-expense').textContent = `-${expense.toLocaleString('vi-VN')} đ`;
  
  const balanceEl = document.getElementById('month-balance');
  balanceEl.textContent = `${balance >= 0 ? '+' : ''}${balance.toLocaleString('vi-VN')} đ`;
  balanceEl.className = `money ${balance >= 0 ? 'plus' : 'minus'}`;
}

// Xử lý chọn tháng
document.getElementById('month-select').addEventListener('change', (e) => {
  const [year, month] = e.target.value.split('-');
  currentViewYear = parseInt(year);
  currentViewMonth = parseInt(month);
  showAll = false;
  init();
});

// Xử lý nút prev/next month
document.getElementById('prev-month').addEventListener('click', () => {
  currentViewMonth--;
  if (currentViewMonth < 0) {
    currentViewMonth = 11;
    currentViewYear--;
  }
  showAll = false;
  init();
});

document.getElementById('next-month').addEventListener('click', () => {
  currentViewMonth++;
  if (currentViewMonth > 11) {
    currentViewMonth = 0;
    currentViewYear++;
  }
  showAll = false;
  init();
});

// Xử lý nút "Xem tất cả"
document.getElementById('show-more-btn').addEventListener('click', () => {
  showAll = !showAll;
  init();
});

init();
displayQuickNotes();

list.addEventListener('click', event => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest('button[data-action]');
  const transactionId = button?.closest('li')?.dataset.transactionId;
  if (!button || !transactionId) {
    return;
  }

  if (button.dataset.action === 'edit') {
    editTransaction(transactionId);
  } else if (button.dataset.action === 'delete') {
    removeTransaction(transactionId);
  }
});

// Lắng nghe sự kiện bấm nút Thêm
form.addEventListener('submit', addTransaction);

// ===== QUICK NOTES FUNCTIONS =====
// Hiển thị modal thêm ghi chú nhanh
function showAddQuickNote() {
  editingNoteId = null;
  document.getElementById('modal-title').textContent = 'Thêm ghi chú nhanh';
  document.getElementById('note-text').value = '';
  document.getElementById('note-amount').value = '';
  document.querySelector('input[name="note-type"][value="income"]').checked = true;
  document.getElementById('quick-note-modal').style.display = 'flex';
}

// Đóng modal
function closeQuickNoteModal() {
  document.getElementById('quick-note-modal').style.display = 'none';
  editingNoteId = null;
}

// Hiển thị modal sửa ghi chú nhanh
function editQuickNote(id) {
  const note = quickNotes.find(n => n.id === id);
  if (note) {
    editingNoteId = id;
    document.getElementById('modal-title').textContent = 'Sửa ghi chú nhanh';
    document.getElementById('note-text').value = note.text;
    document.getElementById('note-amount').value = Math.abs(note.amount).toLocaleString('vi-VN');
    
    const type = note.amount < 0 ? 'expense' : 'income';
    document.querySelector(`input[name="note-type"][value="${type}"]`).checked = true;
    
    document.getElementById('quick-note-modal').style.display = 'flex';
  }
}

// Format số tiền cho ghi chú
const noteAmountInput = document.getElementById('note-amount');
noteAmountInput.addEventListener('blur', (e) => {
  let value = e.target.value.replace(/,/g, '').trim();
  if (value && !isNaN(value) && value !== '') {
    const formatted = value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    e.target.value = formatted;
  }
});

noteAmountInput.addEventListener('focus', (e) => {
  let value = e.target.value.replace(/,/g, '');
  if (value) {
    e.target.value = value;
  }
});

// Xử lý form ghi chú nhanh
document.getElementById('quick-note-form').addEventListener('submit', (e) => {
  e.preventDefault();
  
  const noteText = document.getElementById('note-text').value.trim();
  const noteAmount = document.getElementById('note-amount').value.replace(/,/g, '').trim();
  const noteType = document.querySelector('input[name="note-type"]:checked').value;
  
  if (!noteText || !noteAmount) {
    alert('Vui lòng nhập đầy đủ thông tin!');
    return;
  }
  
  const finalAmount = noteType === 'expense' ? -Math.abs(+noteAmount) : Math.abs(+noteAmount);
  
  if (editingNoteId !== null) {
    // Sửa ghi chú
    const index = quickNotes.findIndex(n => n.id === editingNoteId);
    if (index !== -1) {
      quickNotes[index].text = noteText;
      quickNotes[index].amount = finalAmount;
    }
  } else {
    // Thêm ghi chú mới
    const newNote = {
      id: generateID(),
      text: noteText,
      amount: finalAmount
    };
    quickNotes.push(newNote);
  }
  
  updateQuickNotesStorage();
  displayQuickNotes();
  closeQuickNoteModal();
});

// Hiển thị danh sách ghi chú nhanh
function displayQuickNotes() {
  const container = document.getElementById('quick-notes-list');
  container.innerHTML = '';
  
  if (quickNotes.length === 0) {
    container.innerHTML = '<p class="no-notes">Chưa có ghi chú nhanh nào. Thêm ghi chú để thêm giao dịch nhanh hơn!</p>';
    return;
  }
  
  quickNotes.forEach(note => {
    const noteEl = document.createElement('div');
    noteEl.classList.add('quick-note-item');
    noteEl.classList.add(note.amount < 0 ? 'expense' : 'income');
    
    const sign = note.amount < 0 ? '-' : '+';
    const formattedAmount = Math.abs(note.amount).toLocaleString('vi-VN');
    
    noteEl.innerHTML = `
      <div class="quick-note-content">
        <span class="quick-note-text"></span>
        <span class="quick-note-amount">${sign}${formattedAmount} đ</span>
      </div>
      <div class="quick-note-actions">
        <button type="button" data-action="use" class="btn-use" title="Sử dụng">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5l-6 6-3-3"/>
          </svg>
        </button>
        <button type="button" data-action="edit" class="btn-edit" title="Sửa">✏️</button>
        <button type="button" data-action="delete" class="btn-delete" title="Xóa">🗑️</button>
      </div>
    `;
    noteEl.dataset.noteId = String(note.id);
    noteEl.querySelector('.quick-note-text').textContent = note.text;
    
    container.appendChild(noteEl);
  });
}

document.getElementById('quick-notes-list').addEventListener('click', event => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest('button[data-action]');
  const noteId = button?.closest('.quick-note-item')?.dataset.noteId;
  if (!button || !noteId) {
    return;
  }

  if (button.dataset.action === 'use') {
    useQuickNote(noteId);
  } else if (button.dataset.action === 'edit') {
    editQuickNote(noteId);
  } else if (button.dataset.action === 'delete') {
    deleteQuickNote(noteId);
  }
});

// Sử dụng ghi chú nhanh (thêm vào giao dịch)
function useQuickNote(id) {
  const note = quickNotes.find(n => n.id === id);
  if (note) {
    const transaction = {
      id: generateID(),
      text: note.text,
      amount: note.amount,
      date: new Date().toISOString()
    };
    
    transactions.push(transaction);
    updateLocalStorage();
    init();
    
    // Hiển thị thông báo
    showNotification(`Đã thêm: ${note.text}`);
  }
}

// Xóa ghi chú nhanh
function deleteQuickNote(id) {
  if (confirm('Bạn có chắc muốn xóa ghi chú này?')) {
    quickNotes = quickNotes.filter(n => n.id !== id);
    updateQuickNotesStorage();
    displayQuickNotes();
  }
}

// Cập nhật localStorage cho ghi chú nhanh
function updateQuickNotesStorage() {
  localStorage.setItem(accountStorageKey('quick-notes'), JSON.stringify(quickNotes));
}

// Hiển thị thông báo tạm thời
function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 2000);
}

window.showAddQuickNote = showAddQuickNote;
window.closeQuickNoteModal = closeQuickNoteModal;
