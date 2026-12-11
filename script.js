// =========================================================================
// 1. QUẢN LÝ DỮ LIỆU & LOCALSTORAGE
// =========================================================================
const STORAGE_KEY = 'cliniccare_appointments';
let sortAscending = true; // Mặc định sắp xếp ngày khám tăng dần

function getAppointments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveAppointments(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// Lấy ngày hôm nay theo định dạng YYYY-MM-DD (múi giờ địa phương)
function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Định dạng YYYY-MM-DD sang DD/MM/YYYY để hiển thị
function formatDateVN(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

// =========================================================================
// 2. ĐIỀU HƯỚNG SPA GIỮA 3 GIAO DIỆN
// =========================================================================
const navButtons = document.querySelectorAll('.nav-btn');
const viewSections = document.querySelectorAll('.view-section');

function switchView(targetId) {
  navButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === targetId);
  });
  viewSections.forEach((sec) => {
    sec.classList.toggle('active', sec.id === targetId);
  });

  if (targetId === 'view-admin') {
    renderAppointmentTable();
  } else if (targetId === 'view-dashboard') {
    renderDashboard();
  }
}

navButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.target));
});

// =========================================================================
// 3. GIAO DIỆN 1: VALIDATION, TẠO MÃ CC-XXXX-DDMMYYYY & LƯU LỊCH HẸN
// =========================================================================
const bookingForm = document.getElementById('booking-form');
const dateInput = document.getElementById('date');

// Chặn chọn ngày trong quá khứ ngay trên thuộc tính min của input date
dateInput.min = getTodayISO();

// Hàm tạo mã lịch hẹn: CC-[Mã Ngẫu nhiên 4 chữ số]-[NgàyThángNăm]
function generateAppointmentCode(isoDate) {
  const random4Digits = Math.floor(1000 + Math.random() * 9000); // 1000 - 9999
  const [year, month, day] = isoDate.split('-');
  const datePart = `${day}${month}${year}`; // DDMMYYYY
  return `CC-${random4Digits}-${datePart}`;
}

function setFieldError(inputId, message) {
  const inputEl = document.getElementById(inputId);
  const errEl = document.getElementById(`err-${inputId}`);
  if (message) {
    inputEl.classList.add('invalid');
    errEl.textContent = message;
  } else {
    inputEl.classList.remove('invalid');
    errEl.textContent = '';
  }
}

function validateBookingForm() {
  let isValid = true;

  const fullName = document.getElementById('fullName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const department = document.getElementById('department').value;
  const date = document.getElementById('date').value;
  const timeSlot = document.getElementById('timeSlot').value;
  const symptoms = document.getElementById('symptoms').value.trim();

  // 1. Họ tên
  if (!fullName) {
    setFieldError('fullName', 'Vui lòng nhập họ tên bệnh nhân.');
    isValid = false;
  } else {
    setFieldError('fullName', '');
  }

  // 2. Số điện thoại Việt Nam (10 chữ số, bắt đầu bằng 0 và đầu số hợp lệ)
  const vnPhoneRegex = /^0(3|5|7|8|9)[0-9]{8}$/;
  if (!phone) {
    setFieldError('phone', 'Vui lòng nhập số điện thoại.');
    isValid = false;
  } else if (!vnPhoneRegex.test(phone)) {
    setFieldError('phone', 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng số 0 hợp lệ (VD: 0912345678).');
    isValid = false;
  } else {
    setFieldError('phone', '');
  }

  // 3. Email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    setFieldError('email', 'Vui lòng nhập địa chỉ email.');
    isValid = false;
  } else if (!emailRegex.test(email)) {
    setFieldError('email', 'Định dạng email không hợp lệ.');
    isValid = false;
  } else {
    setFieldError('email', '');
  }

  // 4. Khoa khám
  if (!department) {
    setFieldError('department', 'Vui lòng chọn chuyên khoa khám.');
    isValid = false;
  } else {
    setFieldError('department', '');
  }

  // 5. Ngày khám (không được chọn ngày trong quá khứ)
  const todayISO = getTodayISO();
  if (!date) {
    setFieldError('date', 'Vui lòng chọn ngày khám.');
    isValid = false;
  } else if (date < todayISO) {
    setFieldError('date', 'Không được chọn ngày trong quá khứ.');
    isValid = false;
  } else {
    setFieldError('date', '');
  }

  // 6. Khung giờ khám
  if (!timeSlot) {
    setFieldError('timeSlot', 'Vui lòng chọn khung giờ khám.');
    isValid = false;
  } else {
    setFieldError('timeSlot', '');
  }

  // 7. Triệu chứng bệnh
  if (!symptoms) {
    setFieldError('symptoms', 'Vui lòng mô tả triệu chứng bệnh.');
    isValid = false;
  } else {
    setFieldError('symptoms', '');
  }

  return isValid
    ? { fullName, phone, email, department, date, timeSlot, symptoms }
    : null;
}

// Xóa thông báo lỗi ngay khi người dùng nhập lại
['fullName', 'phone', 'email', 'department', 'date', 'timeSlot', 'symptoms'].forEach((id) => {
  const el = document.getElementById(id);
  el.addEventListener('input', () => setFieldError(id, ''));
  el.addEventListener('change', () => setFieldError(id, ''));
});

// Modal tùy chỉnh
const successModal = document.getElementById('success-modal');
const modalCodeEl = document.getElementById('modal-appointment-code');
const modalSummaryEl = document.getElementById('modal-summary');

function openSuccessModal(appointment) {
  modalCodeEl.textContent = appointment.id;
  modalSummaryEl.textContent = `Bệnh nhân: ${appointment.fullName} • Khoa ${appointment.department} • ${formatDateVN(appointment.date)} (${appointment.timeSlot})`;
  successModal.classList.add('open');
}

document.getElementById('btn-close-modal').addEventListener('click', () => {
  successModal.classList.remove('open');
});

document.getElementById('btn-go-admin').addEventListener('click', () => {
  successModal.classList.remove('open');
  switchView('view-admin');
});

successModal.addEventListener('click', (e) => {
  if (e.target === successModal) {
    successModal.classList.remove('open');
  }
});

// Xử lý submit form đặt lịch
bookingForm.addEventListener('submit', function (e) {
  e.preventDefault();
  const formData = validateBookingForm();
  if (!formData) return;

  const appointments = getAppointments();

  // Đảm bảo mã lịch hẹn không trùng lặp
  let code = generateAppointmentCode(formData.date);
  while (appointments.some((item) => item.id === code)) {
    code = generateAppointmentCode(formData.date);
  }

  const newAppointment = {
    id: code,
    ...formData,
    status: 'Chờ xác nhận',
    createdAt: new Date().toISOString()
  };

  appointments.push(newAppointment);
  saveAppointments(appointments);

  bookingForm.reset();
  dateInput.min = getTodayISO();
  openSuccessModal(newAppointment);
});

// =========================================================================
// 4. GIAO DIỆN 2: TRA CỨU, SẮP XẾP & CẬP NHẬT TRẠNG THÁI LỊCH HẸN
// =========================================================================
const tableBody = document.getElementById('appointment-table-body');
const searchInput = document.getElementById('search-input');
const btnSortDate = document.getElementById('btn-sort-date');

function getStatusBadgeClass(status) {
  if (status === 'Đã xác nhận') return 'status-confirmed';
  if (status === 'Đã hủy') return 'status-cancelled';
  return 'status-pending';
}

function updateAppointmentStatus(id, newStatus) {
  const appointments = getAppointments();
  const index = appointments.findIndex((item) => item.id === id);
  if (index !== -1) {
    appointments[index].status = newStatus;
    saveAppointments(appointments);
    renderAppointmentTable();
  }
}

function renderAppointmentTable() {
  const keyword = searchInput.value.trim().toLowerCase();
  let list = getAppointments();

  // 1. Lọc theo Số điện thoại hoặc Mã lịch hẹn
  if (keyword) {
    list = list.filter(
      (item) =>
        item.id.toLowerCase().includes(keyword) ||
        item.phone.includes(keyword)
    );
  }

  // 2. Sắp xếp theo Ngày khám (Tăng dần / Giảm dần)
  list.sort((a, b) => {
    const compareDate = a.date.localeCompare(b.date);
    if (compareDate !== 0) {
      return sortAscending ? compareDate : -compareDate;
    }
    return sortAscending
      ? a.timeSlot.localeCompare(b.timeSlot)
      : b.timeSlot.localeCompare(a.timeSlot);
  });

  tableBody.innerHTML = '';

  if (list.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">
          Không tìm thấy lịch hẹn nào phù hợp. Hãy đặt lịch mới hoặc thử từ khóa khác.
        </td>
      </tr>
    `;
    return;
  }

  list.forEach((item) => {
    const tr = document.createElement('tr');
    const isPending = item.status === 'Chờ xác nhận';

    tr.innerHTML = `
      <td><span class="code-badge">${item.id}</span></td>
      <td>
        <strong>${item.fullName}</strong><br>
        <small style="color: var(--text-muted);">${item.symptoms}</small>
      </td>
      <td>${item.phone}</td>
      <td>Khoa ${item.department}</td>
      <td>
        <strong>${formatDateVN(item.date)}</strong><br>
        <small style="color: var(--text-muted);">${item.timeSlot}</small>
      </td>
      <td>
        <span class="status-badge ${getStatusBadgeClass(item.status)}">${item.status}</span>
      </td>
      <td>
        <div class="action-group">
          ${
            isPending
              ? `
                <button type="button" class="btn-sm btn-confirm" data-id="${item.id}" data-action="Đã xác nhận">Xác nhận</button>
                <button type="button" class="btn-sm btn-cancel" data-id="${item.id}" data-action="Đã hủy">Hủy</button>
              `
              : `<span style="font-size: 12px; color: var(--text-muted);">Đã xử lý</span>`
          }
        </div>
      </td>
    `;

    tableBody.appendChild(tr);
  });
}

// Lắng nghe tìm kiếm trực tiếp trên bảng
searchInput.addEventListener('input', renderAppointmentTable);

// Lắng nghe nút đổi chiều sắp xếp
btnSortDate.addEventListener('click', () => {
  sortAscending = !sortAscending;
  btnSortDate.textContent = sortAscending
    ? 'Sắp xếp ngày khám: Tăng dần ↑'
    : 'Sắp xếp ngày khám: Giảm dần ↓';
  renderAppointmentTable();
});

// Ủy quyền sự kiện (Event Delegation) cho nút Xác nhận / Hủy trên từng dòng
tableBody.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  updateAppointmentStatus(id, action);
});

// =========================================================================
// 5. GIAO DIỆN 3: THỐNG KÊ PHÒNG KHÁM & DỮ LIỆU MẪU
// =========================================================================
function renderDashboard() {
  const list = getAppointments();
  const total = list.length;
  const pending = list.filter((x) => x.status === 'Chờ xác nhận').length;
  const confirmed = list.filter((x) => x.status === 'Đã xác nhận').length;
  const cancelled = list.filter((x) => x.status === 'Đã hủy').length;

  document.getElementById('kpi-total').textContent = total;
  document.getElementById('kpi-pending').textContent = pending;
  document.getElementById('kpi-confirmed').textContent = confirmed;
  document.getElementById('kpi-cancelled').textContent = cancelled;

  // Thống kê theo chuyên khoa
  const departments = ['Nội', 'Ngoại', 'Nhi', 'Răng Hàm Mặt'];
  const deptContainer = document.getElementById('dept-stats-container');
  deptContainer.innerHTML = '';

  departments.forEach((dept) => {
    const count = list.filter((x) => x.department === dept).length;
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;

    const div = document.createElement('div');
    div.className = 'dept-item';
    div.innerHTML = `
      <div class="dept-header">
        <span>Khoa ${dept}</span>
        <span>${count} ca (${percent}%)</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${percent}%"></div>
      </div>
    `;
    deptContainer.appendChild(div);
  });

  // Danh sách lịch khám hôm nay
  const todayISO = getTodayISO();
  document.getElementById('today-date-label').textContent = `Ngày hiện tại: ${formatDateVN(todayISO)}`;
  const todayList = list.filter((x) => x.date === todayISO);
  const todayContainer = document.getElementById('today-list-container');

  if (todayList.length === 0) {
    todayContainer.innerHTML = `<p style="color: var(--text-muted); font-size: 14px;">Chưa có lịch hẹn nào trong ngày hôm nay.</p>`;
  } else {
    todayContainer.innerHTML = '';
    todayList.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'today-item';
      row.innerHTML = `
        <div>
          <strong>${item.fullName}</strong> — <span style="color: var(--primary-dark);">Khoa ${item.department}</span><br>
          <small style="color: var(--text-muted);">${item.id} • ${item.timeSlot}</small>
        </div>
        <span class="status-badge ${getStatusBadgeClass(item.status)}">${item.status}</span>
      `;
      todayContainer.appendChild(row);
    });
  }
}

// Nạp dữ liệu mẫu phục vụ kiểm thử nhanh
document.getElementById('btn-seed-data').addEventListener('click', () => {
  const today = getTodayISO();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;

  const sampleData = [
    {
      id: generateAppointmentCode(today),
      fullName: 'Trần Minh Quân',
      phone: '0901234567',
      email: 'quan.tran@example.com',
      department: 'Nội',
      date: today,
      timeSlot: 'Sáng: 08:00 - 11:30',
      symptoms: 'Đau đầu, chóng mặt nhẹ vào buổi sáng',
      status: 'Chờ xác nhận',
      createdAt: new Date().toISOString()
    },
    {
      id: generateAppointmentCode(today),
      fullName: 'Lê Thị Thu Hà',
      phone: '0987654321',
      email: 'ha.le@example.com',
      department: 'Răng Hàm Mặt',
      date: today,
      timeSlot: 'Chiều: 13:30 - 17:00',
      symptoms: 'Đau răng khôn hàm dưới bên phải',
      status: 'Đã xác nhận',
      createdAt: new Date().toISOString()
    },
    {
      id: generateAppointmentCode(tomorrow),
      fullName: 'Phạm Hoàng Nam',
      phone: '0918273645',
      email: 'nam.pham@example.com',
      department: 'Nhi',
      date: tomorrow,
      timeSlot: 'Sáng: 08:00 - 11:30',
      symptoms: 'Bé sốt 38.5 độ, ho khan',
      status: 'Chờ xác nhận',
      createdAt: new Date().toISOString()
    },
    {
      id: generateAppointmentCode(tomorrow),
      fullName: 'Võ Ngọc Mai',
      phone: '0356789123',
      email: 'mai.vo@example.com',
      department: 'Ngoại',
      date: tomorrow,
      timeSlot: 'Chiều: 13:30 - 17:00',
      symptoms: 'Tái khám vết thương phần mềm ở tay',
      status: 'Đã hủy',
      createdAt: new Date().toISOString()
    }
  ];

  const current = getAppointments();
  saveAppointments([...current, ...sampleData]);
  renderDashboard();
});

// Xóa toàn bộ dữ liệu trong localStorage
document.getElementById('btn-clear-data').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  renderDashboard();
});