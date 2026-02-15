import React, { useState, useEffect, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { ToastContainer, toast } from 'react-toastify';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'react-toastify/dist/ReactToastify.css';
import 'animate.css';
import './App.css';
import { v4 as uuidv4 } from 'uuid';

// دالة مساعدة لتوليد بيانات تجريبية
const generateSampleData = () => {
  return [
    {
      id: uuidv4(),
      name: 'أحمد محمد',
      phone: '0501234567',
      procedureCode: 'فحص عام',
      reservationType: 'pre-booked',
      reservationDate: new Date().toISOString().split('T')[0],
      status: 'upcoming',
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      name: 'سارة علي',
      phone: '0559876543',
      procedureCode: 'تنظيف أسنان',
      reservationType: 'walk-in',
      reservationDate: new Date().toISOString().split('T')[0],
      status: 'waiting',
      arrivalTime: new Date().toLocaleTimeString('ar-SA'),
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      name: 'خالد عمر',
      phone: '0534567890',
      procedureCode: 'حشو أسنان',
      reservationType: 'emergency',
      reservationDate: new Date().toISOString().split('T')[0],
      status: 'examination',
      arrivalTime: new Date().toLocaleTimeString('ar-SA'),
      examinationStart: new Date().toISOString(),
      createdAt: new Date().toISOString()
    }
  ];
};

function App() {
  // حالة المرضى
  const [patients, setPatients] = useState(() => {
    const saved = localStorage.getItem('clinic-patients');
    return saved ? JSON.parse(saved) : generateSampleData();
  });

  // حالة نموذج الحجز
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);

  // حفظ البيانات في LocalStorage
  useEffect(() => {
    localStorage.setItem('clinic-patients', JSON.stringify(patients));
  }, [patients]);

  // دالة إضافة/تحديث حجز
  const handleSaveReservation = useCallback((patientData) => {
    if (editingPatient) {
      setPatients(prev => prev.map(p => 
        p.id === editingPatient.id ? { ...p, ...patientData } : p
      ));
      toast.success('تم تحديث الحجز بنجاح', {
        position: 'top-center',
        autoClose: 3000
      });
    } else {
      const newPatient = {
        id: uuidv4(),
        ...patientData,
        status: 'upcoming',
        createdAt: new Date().toISOString()
      };
      setPatients(prev => [...prev, newPatient]);
      toast.success('تم إضافة الحجز بنجاح', {
        position: 'top-center',
        autoClose: 3000
      });
    }
    setShowModal(false);
    setEditingPatient(null);
  }, [editingPatient]);

  // دالة إلغاء الحجز
  const handleCancelReservation = useCallback((patientId) => {
    setPatients(prev => prev.filter(p => p.id !== patientId));
    toast.info('تم إلغاء الحجز', {
      position: 'top-center',
      autoClose: 3000
    });
  }, []);

  // دالة نقل المريض بين الأعمدة
  const handleDragEnd = useCallback((result) => {
    const { destination, source, draggableId } = result;

    // التحقق من صحة الإسقاط
    if (!destination) return;
    if (destination.droppableId === source.droppableId && 
        destination.index === source.index) return;

    // تحديث حالة المريض
    setPatients(prev => {
      const updatedPatients = prev.map(p => {
        if (p.id === draggableId) {
          const newStatus = destination.droppableId;
          let updatedPatient = { ...p, status: newStatus };
          
          // إضافة وقت الوصول إذا انتقل لعمود المنتظرين
          if (newStatus === 'waiting' && !p.arrivalTime) {
            updatedPatient.arrivalTime = new Date().toLocaleTimeString('ar-SA');
          }
          
          // إضافة وقت بدء الكشف إذا انتقل لعمود الكشف
          if (newStatus === 'examination' && !p.examinationStart) {
            updatedPatient.examinationStart = new Date().toISOString();
          }
          
          return updatedPatient;
        }
        return p;
      });
      
      toast.info(`تم نقل المريض إلى ${getColumnName(destination.droppableId)}`, {
        position: 'bottom-center',
        autoClose: 2000
      });
      
      return updatedPatients;
    });
  }, []);

  // دالة لفتح نموذج التعديل
  const handleEdit = useCallback((patient) => {
    setEditingPatient(patient);
    setShowModal(true);
  }, []);

  // حساب الإحصائيات
  const stats = {
    upcoming: patients.filter(p => p.status === 'upcoming').length,
    waiting: patients.filter(p => p.status === 'waiting').length,
    examination: patients.filter(p => p.status === 'examination').length
  };

  // تجميع المرضى حسب الحالة
  const getPatientsByStatus = (status) => {
    return patients
      .filter(p => p.status === status)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  // الحصول على اسم العمود
  const getColumnName = (status) => {
    switch (status) {
      case 'upcoming': return 'القائمة القادمة';
      case 'waiting': return 'قائمة الانتظار';
      case 'examination': return 'في الكشف';
      default: return '';
    }
  };

  // الحصول على لون أيقونة نوع الحجز
  const getTypeIconColor = (type) => {
    switch (type) {
      case 'pre-booked': return '#0d6efd';
      case 'walk-in': return '#198754';
      case 'emergency': return '#dc3545';
      default: return '#6c757d';
    }
  };

  // الحصول على نص نوع الحجز
  const getTypeLabel = (type) => {
    switch (type) {
      case 'pre-booked': return 'حجز مسبق';
      case 'walk-in': return 'حضور مباشر';
      case 'emergency': return 'حالة إسعافية';
      default: return type;
    }
  };

  return (
    <div className="app-container">
      <div className="container-fluid main-content">
        {/* رأس التطبيق */}
        <div className="app-header d-flex justify-content-between align-items-center flex-wrap">
          <div>
            <h1 className="animate__animated animate__fadeIn">
              🏥 لوحة الحجوزات
            </h1>
            <p className="subtitle">إدارة مواعيد المرضى ومتابعتها</p>
          </div>
          <button 
            className="btn btn-light btn-hover animate__animated animate__fadeIn"
            onClick={() => setShowModal(true)}
            style={{ fontWeight: '600' }}
          >
            ➕ إضافة حجز جديد
          </button>
        </div>

        {/* شريط الإحصائيات */}
        <div className="stats-bar">
          <div className="stat-card upcoming animate__animated animate__fadeInUp">
            <div className="stat-value">{stats.upcoming}</div>
            <div className="stat-label">القادمون</div>
          </div>
          <div className="stat-card waiting animate__animated animate__fadeInUp" style={{ animationDelay: '0.1s' }}>
            <div className="stat-value">{stats.waiting}</div>
            <div className="stat-label">في الانتظار</div>
          </div>
          <div className="stat-card examination animate__animated animate__fadeInUp" style={{ animationDelay: '0.2s' }}>
            <div className="stat-value">{stats.examination}</div>
            <div className="stat-label">في الكشف</div>
          </div>
        </div>

        {/* لوحة Kanban */}
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="kanban-board">
            {['upcoming', 'waiting', 'examination'].map((status) => (
              <div key={status} className="kanban-column">
                <div className={`column-header ${status}`}>
                  <span className="column-title">
                    {status === 'upcoming' && '📅'}
                    {status === 'waiting' && '⏳'}
                    {status === 'examination' && '👨‍⚕️'}
                    {getColumnName(status)}
                  </span>
                  <span className="column-count">
                    {getPatientsByStatus(status).length}
                  </span>
                </div>
                
                <Droppable droppableId={status}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`column-content ${
                        snapshot.isDraggingOver ? 'drop-zone-active' : ''
                      }`}
                    >
                      {getPatientsByStatus(status).length === 0 ? (
                        <div className="empty-state">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                          </svg>
                          <p>لا توجد حجوزات</p>
                        </div>
                      ) : (
                        getPatientsByStatus(status).map((patient, index) => (
                          <Draggable 
                            key={patient.id} 
                            draggableId={patient.id} 
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`card mb-3 card-hover animate__animated animate__fadeIn ${
                                  snapshot.isDragging ? 'dragging' : ''
                                }`}
                                style={{
                                  ...provided.draggableProps.style,
                                  backgroundColor: 'white',
                                  borderRadius: '10px',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                }}
                              >
                                <div className="card-body" style={{ padding: '16px' }}>
                                  {/* اسم المريض */}
                                  <h5 className="card-title" style={{ 
                                    fontWeight: '600', 
                                    marginBottom: '8px',
                                    fontSize: '16px'
                                  }}>
                                    {patient.name}
                                  </h5>
                                  
                                  {/* رمز العملية */}
                                  <p className="card-text" style={{ 
                                    color: '#6c757d', 
                                    fontSize: '14px',
                                    marginBottom: '8px'
                                  }}>
                                    🔧 {patient.procedureCode}
                                  </p>
                                  
                                  {/* نوع الحجز */}
                                  <div style={{ 
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    color: 'white',
                                    backgroundColor: getTypeIconColor(patient.reservationType)
                                  }}>
                                    {getTypeLabel(patient.reservationType)}
                                  </div>
                                  
                                  {/* معلومات إضافية */}
                                  <div className="mt-2" style={{ fontSize: '12px', color: '#6c757d' }}>
                                    {patient.arrivalTime && (
                                      <div>🕐 وصل: {patient.arrivalTime}</div>
                                    )}
                                    <div>📱 {patient.phone}</div>
                                  </div>
                                  
                                  {/* أزرار الإجراءات */}
                                  <div className="mt-3 d-flex gap-2">
                                    <button 
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => handleCancelReservation(patient.id)}
                                      title="إلغاء الحجز"
                                    >
                                      ❌ إلغاء
                                    </button>
                                    <a 
                                      href={`tel:${patient.phone}`}
                                      className="btn btn-sm btn-outline-success"
                                      title="اتصال"
                                    >
                                      📞 اتصال
                                    </a>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>

        {/* نموذج الحجز */}
        <ReservationModal 
          show={showModal}
          onClose={() => {
            setShowModal(false);
            setEditingPatient(null);
          }}
          onSave={handleSaveReservation}
          editingPatient={editingPatient}
        />

        {/* إشعارات Toast */}
        <ToastContainer
          position="bottom-center"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </div>
    </div>
  );
}

// مكون نموذج الحجز
function ReservationModal({ show, onClose, onSave, editingPatient }) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    procedureCode: '',
    reservationType: 'pre-booked',
    reservationDate: new Date().toISOString().split('T')[0]
  });

  const [errors, setErrors] = useState({});

  // تحديث البيانات عند فتح النموذج للتحرير
  useEffect(() => {
    if (editingPatient) {
      setFormData({
        name: editingPatient.name,
        phone: editingPatient.phone,
        procedureCode: editingPatient.procedureCode,
        reservationType: editingPatient.reservationType,
        reservationDate: editingPatient.reservationDate
      });
    } else {
      setFormData({
        name: '',
        phone: '',
        procedureCode: '',
        reservationType: 'pre-booked',
        reservationDate: new Date().toISOString().split('T')[0]
      });
    }
    setErrors({});
  }, [editingPatient, show]);

  // التحقق من صحة البيانات
  const validate = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'اسم المريض مطلوب';
    } else if (formData.name.length < 2) {
      newErrors.name = 'اسم المريض يجب أن يكون حرفين على الأقل';
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = 'رقم الهاتف مطلوب';
    } else if (!/^[0-9]{10}$/.test(formData.phone.replace(/[^\d]/g, ''))) {
      newErrors.phone = 'رقم الهاتف غير صحيح';
    }
    
    if (!formData.procedureCode.trim()) {
      newErrors.procedureCode = 'رمز العملية مطلوب';
    }
    
    if (!formData.reservationDate) {
      newErrors.reservationDate = 'تاريخ الحجز مطلوب';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // معالجة تغيير الحقول
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // إزالة الخطأ عند الكتابة
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // معالجة الإرسال
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validate()) {
      toast.error('يرجى تصحيح الأخطاء أولاً', {
        position: 'top-center',
        autoClose: 3000
      });
      return;
    }
    
    onSave(formData);
  };

  return (
    <div 
      className="modal fade show" 
      style={{ 
        display: show ? 'block' : 'none',
        backgroundColor: 'rgba(0,0,0,0.5)' 
      }}
      tabIndex="-1"
      aria-hidden="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content" style={{ borderRadius: '12px' }}>
          <div className="modal-header">
            <h5 className="modal-title">
              {editingPatient ? '✏️ تعديل الحجز' : '➕ حجز جديد'}
            </h5>
            <button 
              type="button" 
              className="btn-close" 
              onClick={onClose}
              aria-label="Close"
            ></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* اسم المريض */}
              <div className="mb-3">
                <label className="form-label">👤 اسم المريض *</label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="أدخل اسم المريض"
                  dir="rtl"
                />
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>

              {/* رقم الهاتف */}
              <div className="mb-3">
                <label className="form-label">📱 رقم الهاتف *</label>
                <input
                  type="tel"
                  className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="مثال: 0501234567"
                  dir="ltr"
                />
                {errors.phone && (
                  <div className="invalid-feedback">{errors.phone}</div>
                )}
              </div>

              {/* رمز العملية */}
              <div className="mb-3">
                <label className="form-label">🔧 رمز العملية *</label>
                <input
                  type="text"
                  className={`form-control ${errors.procedureCode ? 'is-invalid' : ''}`}
                  name="procedureCode"
                  value={formData.procedureCode}
                  onChange={handleChange}
                  placeholder="مثال: فحص عام، تنظيف أسنان"
                  dir="rtl"
                />
                {errors.procedureCode && (
                  <div className="invalid-feedback">{errors.procedureCode}</div>
                )}
              </div>

              {/* نوع الحجز */}
              <div className="mb-3">
                <label className="form-label">📋 نوع الحجز *</label>
                <select
                  className="form-select"
                  name="reservationType"
                  value={formData.reservationType}
                  onChange={handleChange}
                >
                  <option value="pre-booked">📅 حجز مسبق</option>
                  <option value="walk-in">🚶 حضور مباشر</option>
                  <option value="emergency">🚨 حالة إسعافية</option>
                </select>
              </div>

              {/* تاريخ الحجز */}
              <div className="mb-3">
                <label className="form-label">📆 تاريخ الحجز *</label>
                <input
                  type="date"
                  className={`form-control ${errors.reservationDate ? 'is-invalid' : ''}`}
                  name="reservationDate"
                  value={formData.reservationDate}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                />
                {errors.reservationDate && (
                  <div className="invalid-feedback">{errors.reservationDate}</div>
                )}
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary-custom" 
                onClick={onClose}
              >
                إلغاء
              </button>
              <button 
                type="submit" 
                className="btn btn-primary-custom"
              >
                {editingPatient ? '💾 حفظ التغييرات' : '➕ إضافة الحجز'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;
