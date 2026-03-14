import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaTrain, FaUserPlus } from 'react-icons/fa';
import api from '../../services/api.js';
import useToastStore from '../../stores/useToastStore.js';

const SignupPage = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToastStore();
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ employeeId:'', name:'', email:'', phone:'', password:'', division:'', designation:'', role:'USER' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api.post('/auth/register', form);
      success('Registration successful! Your account is pending approval by administrator.');
      navigate('/login');
    } catch (err) {
      showError(err.response?.data?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const fields = [
    { name:'employeeId', label:'Employee ID', type:'text', required:true, placeholder:'e.g. EMP001' },
    { name:'name',       label:'Full Name',   type:'text', required:true, placeholder:'Your full name' },
    { name:'email',      label:'Email',       type:'email',required:true, placeholder:'your@email.com' },
    { name:'phone',      label:'Phone',       type:'tel',  required:false,placeholder:'Phone number' },
    { name:'password',   label:'Password',    type:'password',required:true,placeholder:'Min 6 characters' },
    { name:'division',   label:'Division',    type:'text', required:false,placeholder:'e.g. East Central Railway' },
    { name:'designation',label:'Designation', type:'text', required:false,placeholder:'e.g. Loco Pilot' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <div className="bg-blue-900 p-4 rounded-full">
              <FaTrain className="text-yellow-400 text-3xl" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
          <p className="text-gray-500 text-sm mt-1">Registration requires administrator approval</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {fields.map((f) => (
              <div key={f.name} className={f.name === 'name' || f.name === 'email' || f.name === 'division' ? 'col-span-2' : ''}>
                <label className="block text-xs font-medium text-gray-700 mb-1">{f.label}{f.required && ' *'}</label>
                <input type={f.type} required={f.required} value={form[f.name]}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  placeholder={f.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Role Request</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
            ⚠️ Your account will be <strong>inactive</strong> until approved by a SuperAdmin.
          </div>

          <button type="submit" disabled={isLoading}
            className="w-full bg-blue-900 hover:bg-blue-800 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
            <FaUserPlus /> {isLoading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-700 hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default SignupPage;
