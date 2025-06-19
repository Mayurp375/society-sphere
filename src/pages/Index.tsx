
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ContactForm } from '@/components/contact/ContactForm';
import { motion, AnimatePresence } from 'framer-motion';

// Sidebar navigation items (now header nav)
const sections = [{
  id: 'hero',
  label: 'Home'
}, {
  id: 'about',
  label: 'About Us'
}, {
  id: 'services',
  label: 'Services'
}, {
  id: 'value',
  label: 'Value'
}, {
  id: 'help',
  label: 'How It Helps'
}, {
  id: 'getstarted',
  label: 'Get Started'
}, {
  id: 'contact',
  label: 'Contact'
}];

const serviceSlides = [{
  title: "FINANCIAL MANAGEMENT",
  image: "/Images/financal management.png",
  items: ["Distribution of maintenance bills, collection of dues and maintaining records of the society on timely basis.", "Maintaining bank records of deposits and payments.", "Maintaining records of fixed deposits, its certificates & timely renewal of the same.", "Maintaining up to date records of day to day income and expenditure of the society.", "Any other specific task as per society's requirement."]
}, {
  title: "MAINTENANCE",
  image: "/Images/maintenence.png",
  items: ["Supervising maintenance work as and when required. Updating their progress to the office bearer.", "Supervision of society premises on regular intervals, identifying and informing (if any) urgent work to be done to the office bearers of society.", "Safe guarding assets of the society given in custody.", "Any other specific task as per society's requirement."]
}, {
  title: "ADMINISTRATIVE SERVICES",
  image: "/Images/administrative service.png",
  items: ["Maintaining the records and register of Society as per the bye-laws.", "Coordinating with auditors/accountants or local authority as per requirement.", "Supervision of work, maintaining of attendance and salary records of employees.", "Maintaining vendor's records and their details.", "Circulating circular and notice related to society affairs among the members.", "Updating and reporting to the office bearer of society about day to day operations at regular intervals or on demand.", "Any other specific task as per society's requirement."]
}];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeSection, setActiveSection] = useState('hero');
  const [serviceSlide, setServiceSlide] = useState(0);

  // Scroll to section and set active
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  };

  // Listen to scroll to update active section
  React.useEffect(() => {
    const handleScroll = () => {
      let found = 'hero';
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && window.scrollY + 100 >= el.offsetTop) {
          found = sec.id;
        }
      }
      setActiveSection(found);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  // Animation variants
  const fadeInUp = {
    hidden: { opacity: 0, y: 40 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.7 }
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans text-gray-800 flex flex-col relative">
      {/* Watermark (behind content) */}
      <div 
        style={{
          position: 'fixed',
          zIndex: 0,
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          userSelect: 'none'
        }} 
        aria-hidden="true"
      >
        <img 
          src="/Images/logo.png" 
          alt="Watermark" 
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '40vw',
            minWidth: 320,
            maxWidth: 600,
            opacity: 0.05,
            transform: 'translate(-50%, -50%)',
            filter: 'blur(1px)'
          }} 
        />
      </div>

      {/* Header Navigation */}
      <header className="w-full fixed top-0 left-0 z-30 bg-blue-950 shadow-lg">
        <div className="container mx-auto flex items-center justify-between py-4 px-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <img src="/Images/logo.png" alt="Logo" className="w-10 h-10 rounded-full" />
            <span className="text-white font-bold text-xl hidden sm:inline">Proficient</span>
          </div>
          
          {/* Navigation */}
          <nav className="hidden md:flex gap-2">
            {sections.map(sec => (
              <button
                key={sec.id}
                onClick={() => scrollToSection(sec.id)}
                className={`px-4 py-2 rounded-full transition-all duration-300 text-sm font-semibold border-2 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  activeSection === sec.id 
                    ? 'bg-white text-blue-900 border-blue-800 shadow-lg' 
                    : 'bg-transparent text-white border-blue-700 hover:bg-blue-800 hover:border-blue-600'
                }`}
                aria-label={sec.label}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button className="text-white p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-20 relative z-10">
        <AnimatePresence>
          {/* Hero Section */}
          <motion.section
            id="hero"
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="relative w-full min-h-screen flex items-center justify-center"
          >
            {/* Background image */}
            <img
              src="/Images/Bgimage.jpg"
              alt="Professional Society Management"
              className="absolute inset-0 w-full h-full object-cover z-0"
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/30 z-10" />
            
            {/* Content */}
            <div className="relative z-20 w-full max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
              {/* Left: Headline */}
              <div className="text-white space-y-6">
                <motion.h1
                  className="text-4xl md:text-6xl font-bold leading-tight"
                  initial={{ opacity: 0, y: -30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.7 }}
                >
                  Offering Professional<br />
                  Ethical and Efficient<br />
                  <span className="text-blue-300">Management Solutions</span>
                </motion.h1>
                
                <motion.p
                  className="text-xl md:text-2xl font-light"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.7 }}
                >
                  Dedicated solutions for Co-operative Housing Societies
                </motion.p>
              </div>
              
              {/* Right: Contact Form */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.7 }}
                className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-8"
              >
                <h3 className="text-2xl font-bold text-blue-900 mb-6 text-center">Contact Us</h3>
                <ContactForm />
              </motion.div>
            </div>
          </motion.section>

          {/* About Us Section */}
          <motion.section 
            id="about" 
            className="py-20 bg-white"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-6xl">
              <div className="grid md:grid-cols-2 gap-16 items-center">
                {/* Left: Image */}
                <div className="order-2 md:order-1">
                  <img
                    src="/Images/main.png"
                    alt="About Us Main"
                    className="w-full max-w-lg mx-auto rounded-2xl shadow-xl"
                  />
                </div>
                
                {/* Right: Content */}
                <div className="order-1 md:order-2 space-y-6">
                  <h2 className="text-4xl font-bold text-gray-900 mb-8">About Us</h2>
                  
                  <div className="space-y-4 text-gray-700 leading-relaxed">
                    <p className="text-lg">
                      Proficient is an Initiative by young professionals and
                      entrepreneurs who have successfully handled cooperative
                      society's affairs in the position of the office
                      bearers and the members of the managing committee
                      in their respective co-operative societies.
                    </p>
                    
                    <p className="text-lg">
                      We realized the need for dedicated services that can
                      share the responsibility of management of society's
                      records and day by day affairs. Therefore, we developed
                      a model and implemented our plan on a pilot project
                      basis in order to put an end to the conventional
                      approach adapted by various housing societies.
                    </p>
                    
                    <p className="text-lg">
                      The success of the pilot project led to the thought of
                      implementing the same on a larger scale to share the
                      benefit with other housing societies and create
                      employment opportunities for youngsters and
                      deserving candidates.
                    </p>
                    
                    <p className="text-lg">
                      At Proficient, we ensure professional, ethical and
                      efficient managerial solutions to the co-operative
                      housing societies by designating our professional
                      managers on a full-time, part-time or assignment basis.
                      Our managers will be taking care of day to day
                      operations of society, maintaining documents and the
                      registers as per bye-laws, which will make day to day
                      management of society hassle free.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Services Section */}
          <motion.section 
            id="services" 
            className="py-20 bg-gray-50"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6">
              <h2 className="text-4xl font-bold text-center mb-16 text-gray-900">Our Services</h2>
              
              <div className="flex flex-col items-center max-w-4xl mx-auto">
                <ServiceSliderCard 
                  slide={serviceSlides[serviceSlide]} 
                  slideIndex={serviceSlide} 
                  totalSlides={serviceSlides.length} 
                  onPrev={() => setServiceSlide(prev => prev === 0 ? serviceSlides.length - 1 : prev - 1)} 
                  onNext={() => setServiceSlide(prev => prev === serviceSlides.length - 1 ? 0 : prev + 1)} 
                />
                
                <div className="flex gap-3 mt-8">
                  {serviceSlides.map((_, idx) => (
                    <button
                      key={idx}
                      className={`w-4 h-4 rounded-full transition-all duration-300 ${
                        serviceSlide === idx ? 'bg-blue-600 scale-125' : 'bg-blue-200 hover:bg-blue-300'
                      }`}
                      onClick={() => setServiceSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Value Proposition Section */}
          <motion.section 
            id="value" 
            className="py-20 bg-blue-50"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-6xl">
              <h2 className="text-4xl font-bold mb-12 text-center text-gray-900">What Do We Have To Offer?</h2>
              
              <div className="grid md:grid-cols-2 gap-8">
                {[
                  "A trained manager with ethical and professional approach on full time, part time and assignment basis to manage day to day operation of housing society along with maintaining records and register as per bye laws.",
                  "Panel of Accountants, Auditors and Lawyers for providing required service to housing society.",
                  "Internal Audit Service for Housing Society.",
                  "Network of vendors (Plumbers, Electrician, Security agency etc.) for maintenance of housing society."
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-4 p-6 bg-white rounded-xl shadow-sm">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <p className="text-lg text-gray-700 leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* How It Helps Section */}
          <motion.section 
            id="help" 
            className="py-20 bg-white"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-6xl">
              <h2 className="text-4xl font-bold mb-12 text-center text-gray-900">How It Will Help Society?</h2>
              
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  "Simplified Management of day to day operation of society with transparency and accuracy.",
                  "Timely and efficient maintenance of society premises.",
                  "Up to date and well-maintained documents, records and register of society as per the requirement of bye-laws.",
                  "Quick and time bound execution of task assigned.",
                  "Reduced workload of office bearer and managing committee.",
                  "Happy, satisfied and appreciated managing committee.",
                  "Healthy social Environment in society."
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-4 p-6 bg-gray-50 rounded-xl">
                    <div className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-3"></div>
                    <p className="text-lg text-gray-700 leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* Get Started Section */}
          <motion.section 
            id="getstarted" 
            className="py-20 bg-gradient-to-r from-blue-600 to-blue-800"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto text-center px-6">
              <h2 className="text-4xl font-bold mb-6 text-white">Ready to Get Started?</h2>
              <p className="text-xl mb-12 max-w-3xl mx-auto text-blue-100">
                Access our comprehensive society management system and transform how your society operates
              </p>
              
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button 
                  size="lg" 
                  onClick={handleGetStarted} 
                  className="px-12 py-4 text-lg bg-white text-blue-800 hover:bg-gray-100 font-semibold rounded-full shadow-xl"
                >
                  {isAuthenticated ? 'Go to Dashboard' : 'Login to Your Account'}
                </Button>
              </motion.div>
            </div>
          </motion.section>

          {/* Contact Section */}
          <motion.section 
            id="contact" 
            className="py-20 bg-gray-900 text-white"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-4xl text-center">
              <h2 className="text-4xl font-bold mb-12">Get In Touch</h2>
              
              <div className="grid md:grid-cols-3 gap-8 mb-8">
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-blue-300">Address</h3>
                  <p className="text-gray-300">201, Dhuri Arcade, Navghar, Vasai (W), Maharashtra - 401202</p>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-blue-300">Email</h3>
                  <a 
                    href="mailto:proficient.societymanager@gmail.com" 
                    className="text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    proficient.societymanager@gmail.com
                  </a>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-blue-300">Phone</h3>
                  <p className="text-gray-300">+91 7843 000 126</p>
                  <p className="text-gray-300">+91 9503 449 862</p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Footer */}
          <footer className="bg-gray-950 text-gray-400 text-center py-8">
            <div className="container mx-auto px-6">
              <p>&copy; 2025 Proficient Manager. All rights reserved.</p>
            </div>
          </footer>
        </AnimatePresence>
      </main>
    </div>
  );
};

// Service Slider Component
type ServiceSliderCardProps = {
  slide: {
    title: string;
    items: string[];
    image: string;
  };
  slideIndex: number;
  totalSlides: number;
  onPrev: () => void;
  onNext: () => void;
};

const ServiceSliderCard: React.FC<ServiceSliderCardProps> = ({
  slide,
  slideIndex,
  totalSlides,
  onPrev,
  onNext
}) => {
  return (
    <motion.div 
      className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-2xl mx-auto"
      key={slide.title}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={onPrev} 
          aria-label="Previous" 
          className="text-blue-600 p-3 rounded-full hover:bg-blue-50 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        
        <h3 className="text-2xl font-bold text-center text-gray-900 flex-1">{slide.title}</h3>
        
        <button 
          onClick={onNext} 
          aria-label="Next" 
          className="text-blue-600 p-3 rounded-full hover:bg-blue-50 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      
      {/* Service Image */}
      <div className="mb-8 flex justify-center">
        <img 
          src={slide.image} 
          alt={slide.title} 
          className="w-40 h-40 object-contain rounded-lg bg-gray-50 p-4" 
        />
      </div>
      
      <ul className="space-y-4 text-gray-700">
        {slide.items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <div className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
      
      <div className="text-center mt-8 text-sm text-gray-500">
        {slideIndex + 1} / {totalSlides}
      </div>
    </motion.div>
  );
};

export default Index;
