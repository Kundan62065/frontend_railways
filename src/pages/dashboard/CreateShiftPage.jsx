import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout.jsx';
import { FaTrain, FaUser, FaSave, FaArrowLeft } from 'react-icons/fa';
import dayjs from 'dayjs';
import useToastStore from '../../stores/useToastStore.js';
import api from '../../services/api.js';

const CreateShiftPage = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToastStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const today = dayjs().format('YYYY-MM-DD');
  const [form, setForm] = useState({
    trainNumber:'', trainName:'', locomotiveNo:'', dutyType:'SP',
    signOnStation:'', section:'',
    trainArrivalDate:today, trainArrivalTime:'',
    signOnDate:today,       signOnTime:'',
    timeOfTODate:today,     timeOfTO:'',
    departureDate:today,    departureTime:'',
    locoPilotName:'',  locoPilotId:'',  locoPilotPhone:'',
    trainManagerName:'',trainManagerId:'',trainManagerPhone:'',
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleChange = (e) => set(e.target.name, e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.trainArrivalTime) { showError('Train arrival time is required'); return; }
    if (!form.signOnTime)       { showError('Sign-on time is required'); return; }

    const trainArrivalDateTime = `${form.trainArrivalDate}T${form.trainArrivalTime}:00`;
    const signOnDateTime       = `${form.signOnDate}T${form.signOnTime}:00`;

    if (dayjs(signOnDateTime).isBefore(dayjs(trainArrivalDateTime))) {
      showError('Sign-on time cannot be before train arrival time'); return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        trainNumber:  form.trainNumber,
        trainName:    form.trainName   || undefined,
        locomotiveNo: form.locomotiveNo,
        dutyType:     form.dutyType,
        signOnStation:form.signOnStation,
        section:      form.section,
        trainArrivalDateTime,
        signOnDateTime,
        timeOfTO:          form.timeOfTO      ? `${form.timeOfTODate}T${form.timeOfTO}:00`     : undefined,
        departureDateTime: form.departureTime  ? `${form.departureDate}T${form.departureTime}:00` : undefined,
        locoPilot: {
          employeeId: form.locoPilotId,
          name:       form.locoPilotName,
          phone:      form.locoPilotPhone || undefined,
        },
        trainManager: {
          employeeId: form.trainManagerId,
          name:       form.trainManagerName,
          phone:      form.trainManagerPhone || undefined,
        },
      };

      await api.post('/shifts', payload);
      success('✅ Shift created successfully!');
      navigate('/dashboard/active-shifts');
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to create shift');
    } finally {
      setIsSubmitting(false);
    }
  };

  const InputField = ({ label, name, type='text', required=false, placeholder='', span=false }) => (
    <div className={span ? 'col-span-2' : ''}>
      <label className="block text-xs font-medium text-gray-700 mb-1">{label}{required && ' *'}</label>
      <input type={type} name={name} required={required} value={form[name]} onChange={handleChange}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
    </div>
  );

  const Section = ({ title, icon, children }) => (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">{icon} {title}</h3>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </div>
  );

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700"><FaArrowLeft /></button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><FaTrain className="text-blue-600" /> Create New Shift</h1>
            <p className="text-sm text-gray-500">Register a new loco pilot & guard duty shift</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Train Info */}
          <Section title="Train & Locomotive Information" icon={<FaTrain className="text-blue-600" />}>
            <InputField label="Train Number"   name="trainNumber"   required placeholder="e.g. 12345" />
            <InputField label="Train Name"     name="trainName"              placeholder="e.g. Rajdhani Express" />
            <InputField label="Locomotive No"  name="locomotiveNo"  required placeholder="e.g. WAP-07 12" />
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Duty Type *</label>
              <select name="dutyType" value={form.dutyType} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="SP">SP</option>
                <option value="WR">WR</option>
                <option value="LR">LR</option>
              </select>
            </div>
            <InputField label="Sign-On Station" name="signOnStation" required placeholder="e.g. New Delhi" />
            <InputField label="Section"         name="section"       required placeholder="e.g. New Delhi - Mumbai" />
          </Section>

          {/* Timings */}
          <Section title="Timings" icon={<span>🕐</span>}>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Train Arrival Date *</label>
              <input type="date" name="trainArrivalDate" value={form.trainArrivalDate} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Train Arrival Time *</label>
              <input type="time" name="trainArrivalTime" value={form.trainArrivalTime} onChange={handleChange} required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sign-On Date *</label>
              <input type="date" name="signOnDate" value={form.signOnDate} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sign-On Time *</label>
              <input type="time" name="signOnTime" value={form.signOnTime} onChange={handleChange} required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Take Over Date</label>
              <input type="date" name="timeOfTODate" value={form.timeOfTODate} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Take Over Time</label>
              <input type="time" name="timeOfTO" value={form.timeOfTO} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Departure Date</label>
              <input type="date" name="departureDate" value={form.departureDate} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Departure Time</label>
              <input type="time" name="departureTime" value={form.departureTime} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
          </Section>

          {/* Loco Pilot */}
          <Section title="Loco Pilot" icon={<FaUser className="text-green-600" />}>
            <InputField label="Name"        name="locoPilotName"  required placeholder="Full name" />
            <InputField label="Employee ID" name="locoPilotId"    required placeholder="e.g. LP001" />
            <InputField label="Phone"       name="locoPilotPhone"          placeholder="Phone number" span />
          </Section>

          {/* Train Manager */}
          <Section title="Train Manager / Guard" icon={<FaUser className="text-purple-600" />}>
            <InputField label="Name"        name="trainManagerName"  required placeholder="Full name" />
            <InputField label="Employee ID" name="trainManagerId"    required placeholder="e.g. TM001" />
            <InputField label="Phone"       name="trainManagerPhone"          placeholder="Phone number" span />
          </Section>

          <div className="flex gap-3">
            <button type="button" onClick={() => navigate(-1)}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting}
              className="flex-1 py-3 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
              <FaSave /> {isSubmitting ? 'Creating...' : 'Create Shift'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default CreateShiftPage;
