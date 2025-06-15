
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ContactForm } from '@/components/contact/ContactForm';

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isContactOpen, setIsContactOpen] = useState(false);
  
  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openContactPopup = () => {
    setIsContactOpen(true);
  };

  return (
    <div className="min-h-screen bg-background font-sans text-gray-800">
      {/* Hero Section */}
      <section className="bg-blue-900 text-white py-20">
        <div className="container mx-auto text-center px-6">
          <h1 className="text-4xl font-bold mb-4">Professional, Ethical & Efficient Society Management</h1>
          <p className="text-lg mb-6">Dedicated solutions for Co-operative Housing Societies</p>
          <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
            <DialogTrigger asChild>
              <button 
                onClick={openContactPopup}
                className="bg-white text-blue-900 px-6 py-2 rounded-full font-semibold shadow-lg hover:bg-gray-100 transition-colors"
              >
                Contact Us
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Contact Us</DialogTitle>
              </DialogHeader>
              <ContactForm onSuccess={() => setIsContactOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </section>

      {/* About Us */}
      <section className="py-16 bg-gray-100" id="about">
        <div className="container mx-auto px-6 max-w-4xl">
          <h2 className="text-3xl font-bold mb-4">About Us</h2>
          <p className="text-lg leading-relaxed">
            Proficient provides seamless, transparent, and efficient management for co-operative societies. Our trained managers support day-to-day operations and maintain statutory registers for stress-free society management.
          </p>
        </div>
      </section>

      {/* Services Offered */}
      <section className="py-16" id="services">
        <div className="container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Our Services</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white shadow p-6 rounded-xl">
              <h3 className="text-xl font-semibold mb-3">Financial Management</h3>
              <ul className="list-disc list-inside space-y-2 text-sm">
                <li>Billing & dues collection</li>
                <li>Bank deposit tracking</li>
                <li>FD management</li>
                <li>Income & expense tracking</li>
              </ul>
            </div>

            <div className="bg-white shadow p-6 rounded-xl">
              <h3 className="text-xl font-semibold mb-3">Maintenance</h3>
              <ul className="list-disc list-inside space-y-2 text-sm">
                <li>Repairs supervision</li>
                <li>Routine premise checks</li>
                <li>Asset safety management</li>
              </ul>
            </div>

            <div className="bg-white shadow p-6 rounded-xl">
              <h3 className="text-xl font-semibold mb-3">Administrative Services</h3>
              <ul className="list-disc list-inside space-y-2 text-sm">
                <li>Record maintenance</li>
                <li>Authority coordination</li>
                <li>Employee management</li>
                <li>Vendor coordination</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition */}
      <section className="bg-blue-100 py-16">
        <div className="container mx-auto px-6 max-w-5xl">
          <h2 className="text-3xl font-bold mb-6 text-center">What We Offer</h2>
          <ul className="list-disc list-inside space-y-3 text-lg">
            <li>Trained managers (full-time/part-time/assignment basis)</li>
            <li>Panel of Accountants, Auditors, Lawyers</li>
            <li>Internal audit services</li>
            <li>Vendor network: Plumbers, Electricians, Security</li>
          </ul>
        </div>
      </section>

      {/* How It Helps */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-6 max-w-4xl">
          <h2 className="text-3xl font-bold mb-6 text-center">How It Helps Your Society</h2>
          <ul className="list-disc list-inside space-y-3 text-lg">
            <li>Transparent operations</li>
            <li>Efficient maintenance execution</li>
            <li>Accurate record keeping</li>
            <li>Reduced committee burden</li>
            <li>Cooperative living environment</li>
          </ul>
        </div>
      </section>

      {/* Login Section */}
      <section className="py-16 bg-blue-50">
        <div className="container mx-auto text-center px-6">
          <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto">
            Access our comprehensive society management system
          </p>
          <Button size="lg" onClick={handleGetStarted} className="px-8 py-3 text-lg">
            {isAuthenticated ? 'Go to Dashboard' : 'Login to Your Account'}
          </Button>
        </div>
      </section>

      {/* Contact Section */}
      <section className="bg-gray-100 py-16" id="contact">
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <h2 className="text-3xl font-bold mb-4">Get In Touch</h2>
          <p className="mb-4">201, Dhuri Arcade, Navghar, Vasai (W), Maharashtra - 401202</p>
          <p className="mb-2">Email: <a href="mailto:proficient.societymanager@gmail.com" className="text-blue-700 hover:underline">proficient.societymanager@gmail.com</a></p>
          <p className="mb-6">Phone: +91 7843 000 126 / +91 9503 449 862</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-blue-900 text-white text-center py-4">
        <p>&copy; 2025 Proficient Manager. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Index;
