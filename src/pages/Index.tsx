
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowRight, Building, CheckCircle, Clock, ShieldCheck, Users } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-blue-50">
      {/* Hero Section */}
      <header className="container mx-auto pt-10 pb-20 px-4 sm:px-6 lg:pt-20 lg:pb-28">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-primary sm:text-5xl md:text-6xl">
            ProficientManager.com
          </h1>
          <p className="mt-3 max-w-md mx-auto text-xl text-gray-600 sm:text-2xl md:mt-5 md:max-w-3xl">
            Comprehensive society management system for admins, managers, and residents
          </p>
          <div className="mt-10 flex justify-center">
            <Button size="lg" onClick={handleGetStarted} className="px-8 py-3 text-lg">
              Get Started <ArrowRight className="ml-2" />
            </Button>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Features designed for easy management</h2>
          
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard 
              icon={<Building />}
              title="Society Management"
              description="Manage multiple societies from a single dashboard, including maintenance, events, and finances."
            />
            <FeatureCard 
              icon={<Users />}
              title="Members Directory"
              description="Keep track of residents, committees, and staff with comprehensive member profiles."
            />
            <FeatureCard 
              icon={<ShieldCheck />}
              title="Role-Based Access"
              description="Secure role-based permissions for admins, managers, committees, and members."
            />
            <FeatureCard 
              icon={<Clock />}
              title="Maintenance Scheduling"
              description="Schedule and track regular maintenance activities with automated notifications."
            />
            <FeatureCard 
              icon={<CheckCircle />}
              title="Ticket Management"
              description="Streamlined system for residents to report issues and track resolution progress."
            />
            <FeatureCard 
              icon={<Building />}
              title="Financial Tracking"
              description="Manage society finances including maintenance fees, expenses, and funds allocation."
            />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 bg-blue-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Trusted by societies nationwide</h2>
          
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <TestimonialCard 
              quote="ProficientManager has transformed how we manage our residential complex. Everything from maintenance to finances is now streamlined."
              author="John D., Society Manager"
            />
            <TestimonialCard 
              quote="As a committee member, I can finally track all activities transparently. The role-based access means everyone sees exactly what they need."
              author="Sarah M., Committee Member"
            />
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to transform your society management?</h2>
          <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
            Join thousands of residential societies that rely on ProficientManager for seamless operations
          </p>
          <Button variant="secondary" size="lg" onClick={handleGetStarted}>
            Get Started Today
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between">
            <div className="mb-8 md:mb-0">
              <h3 className="text-2xl font-bold mb-4">ProficientManager.com</h3>
              <p className="text-gray-400 max-w-md">
                Comprehensive society management system for modern residential communities
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider">Solutions</h4>
                <ul className="mt-4 space-y-2">
                  <li><a href="#" className="text-gray-400 hover:text-white">Society Management</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Maintenance</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Events</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Finance</a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider">Support</h4>
                <ul className="mt-4 space-y-2">
                  <li><a href="#" className="text-gray-400 hover:text-white">Help Center</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Documentation</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Contact Us</a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider">Company</h4>
                <ul className="mt-4 space-y-2">
                  <li><a href="#" className="text-gray-400 hover:text-white">About Us</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Careers</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Privacy Policy</a></li>
                  <li><a href="#" className="text-gray-400 hover:text-white">Terms of Service</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8">
            <p className="text-center text-gray-400">&copy; {new Date().getFullYear()} ProficientManager.com. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Feature card component
const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => {
  return (
    <Card className="border-none shadow-md hover:shadow-lg transition-shadow">
      <CardContent className="pt-6">
        <div className="rounded-full bg-blue-100 p-3 w-12 h-12 flex items-center justify-center text-primary mb-4">
          {icon}
        </div>
        <h3 className="text-xl font-medium mb-2">{title}</h3>
        <p className="text-gray-600">{description}</p>
      </CardContent>
    </Card>
  );
};

// Testimonial card component
const TestimonialCard = ({ quote, author }: { quote: string, author: string }) => {
  return (
    <Card className="border-none shadow-md">
      <CardContent className="pt-6">
        <p className="text-lg italic mb-4">&ldquo;{quote}&rdquo;</p>
        <p className="font-medium text-right">— {author}</p>
      </CardContent>
    </Card>
  );
};

export default Index;
