
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, Calendar, TicketCheck, Shield, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const features = [
    {
      icon: Building2,
      title: "Society Management",
      description: "Complete management system for residential societies with member tracking and administration."
    },
    {
      icon: Users,
      title: "Member Portal", 
      description: "Dedicated portals for different user roles including admins, managers, and residents."
    },
    {
      icon: Calendar,
      title: "Event Management",
      description: "Organize and manage society events, meetings, and community activities."
    },
    {
      icon: TicketCheck,
      title: "Maintenance Requests",
      description: "Streamlined system for reporting and tracking maintenance issues and requests."
    },
    {
      icon: Shield,
      title: "Secure Access",
      description: "Role-based access control ensuring data security and privacy for all users."
    },
    {
      icon: Star,
      title: "Premium Features",
      description: "Advanced analytics, reporting, and customization options for enhanced management."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-2">
              <Building2 className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold text-gray-900">SocietySphere</h1>
            </div>
            <Button onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Modern Society
            <span className="text-primary block">Management System</span>
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Streamline your residential society operations with our comprehensive management platform. 
            From member management to maintenance requests, we've got you covered.
          </p>
          <div className="space-x-4">
            <Button size="lg" onClick={() => navigate('/login')}>
              Get Started
            </Button>
            <Button variant="outline" size="lg">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              Everything You Need to Manage Your Society
            </h3>
            <p className="text-lg text-gray-600">
              Powerful features designed to simplify society management
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <feature.icon className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-3xl font-bold mb-4">
            Ready to Transform Your Society Management?
          </h3>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of societies already using SocietySphere
          </p>
          <Button size="lg" variant="secondary" onClick={() => navigate('/login')}>
            Start Your Journey
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <Building2 className="h-6 w-6" />
              <span className="text-lg font-semibold">SocietySphere</span>
            </div>
            <p className="text-gray-400">© 2024 SocietySphere. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
