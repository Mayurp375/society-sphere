import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ContactForm } from '@/components/contact/ContactForm';
import { motion, AnimatePresence } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';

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
  label: 'Offered Value'
}, {
  id: 'help',
  label: 'How It Helps'
}, {
  id: 'getstarted',
  label: 'Get Started'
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
  items: ["Maintain society records, registers, and vendor details as per bye-laws.", "Coordinate with auditors, accountants, and local authorities as needed.", "Supervise staff and manage their attendance and salary records.", "Circulate notices and updates related to society affairs to members.", "Report society operations to office bearers regularly or on request; handle additional assigned tasks."]
}];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeSection, setActiveSection] = useState('hero');
  const [serviceSlide, setServiceSlide] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isMobile = useIsMobile();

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

  // Auto-advance slides
  React.useEffect(() => {
    const interval = setInterval(() => {
      setServiceSlide(prev => (prev + 1) % serviceSlides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="min-h-screen bg-background font-sans text-gray-800 flex flex-col relative"
      style={{
        overflowX: "hidden",
        // Prevent horizontal scroll
      }}
    >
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
            width: isMobile ? '60vw' : '40vw',
            minWidth: isMobile ? 200 : 320,
            maxWidth: isMobile ? 400 : 600,
            opacity: 0.6,
            transform: 'translate(-50%, -50%)',
            filter: 'blur(1px)'
          }} 
        />
      </div>

      {/* Header Navigation */}
      <header className="w-full fixed top-0 left-0 z-30 bg-blue-950 shadow-lg">
        <div className="container mx-auto flex items-center justify-between py-3 px-4 sm:py-4 sm:px-6">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            <img src="/Images/logo.png" alt="Logo" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover" />
            <span className="text-white font-bold text-lg sm:text-xl">Proficient</span>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex gap-2">
            {sections.map(sec => (
              <button
                key={sec.id}
                onClick={() => scrollToSection(sec.id)}
                className={`px-3 py-2 rounded-full transition-all duration-300 text-sm font-semibold border-2 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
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
          <div className="lg:hidden">
            <button 
              className="text-white p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
        
        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-blue-900 border-t border-blue-800">
            <nav className="flex flex-col p-4 space-y-2">
              {sections.map(sec => (
                <button
                  key={sec.id}
                  onClick={() => {
                    scrollToSection(sec.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-3 rounded-lg transition-all duration-300 text-left font-medium ${
                    activeSection === sec.id 
                      ? 'bg-white text-blue-900' 
                      : 'text-white hover:bg-blue-800'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main
        className="flex-1 pt-16 sm:pt-10 relative z-10"
        style={{
          overflowX: "hidden",
          // Prevent horizontal scroll on main content
        }}
      >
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
            <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
              {/* Left: Headline */}
              <div className="text-white space-y-4 sm:space-y-6 text-center lg:text-left">
                <motion.h1
                  className="text-2xl sm:text-4xl lg:text-6xl font-bold leading-tight"
                  initial={{ opacity: 0, y: -30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.7 }}
                >
                  Offering Professional<br />
                  Ethical and Efficient<br />
                  <span className="text-blue-300">Management Solutions</span>
                </motion.h1>
                
                <motion.p
                  className="text-lg sm:text-xl lg:text-2xl font-light"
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
                className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-6 sm:p-8"
              >
                <h3 className="text-xl sm:text-2xl font-bold text-blue-900 mb-4 sm:mb-6 text-center">Contact Us</h3>
                <ContactForm />
              </motion.div>
            </div>
          </motion.section>

          {/* About Us Section */}
          <motion.section 
            id="about" 
            className="py-12 sm:py-16 lg:py-20"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center">
                {/* Left: Image */}
                <div className="order-2 lg:order-1">
                  <img
                    src="/Images/main.png"
                    alt="About Us Main"
                    className="w-full max-w-md sm:max-w-lg mx-auto rounded-2xl shadow-xl"
                  />
                </div>
                
                {/* Right: Content */}
                <div className="order-1 lg:order-2 space-y-4 sm:space-y-6">
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 sm:mb-8 text-center lg:text-left">About Us</h2>
                  
                  <div className="space-y-3 sm:space-y-4 text-gray-700 leading-relaxed text-sm sm:text-base lg:text-lg">
                    <p>
                      Proficient is an Initiative by young professionals and
                      entrepreneurs who have successfully handled cooperative
                      society's affairs in the position of the office
                      bearers and the members of the managing committee
                      in their respective co-operative societies.
                    </p>
                    
                    <p>
                      We realized the need for dedicated services that can
                      share the responsibility of management of society's
                      records and day by day affairs. Therefore, we developed
                      a model and implemented our plan on a pilot project
                      basis in order to put an end to the conventional
                      approach adapted by various housing societies.
                    </p>
                    
                    <p>
                      The success of the pilot project led to the thought of
                      implementing the same on a larger scale to share the
                      benefit with other housing societies and create
                      employment opportunities for youngsters and
                      deserving candidates.
                    </p>
                    
                    <p>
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
            className="py-12 sm:py-16 lg:py-20"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-4 sm:px-6">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-center mb-8 sm:mb-12 lg:mb-16 text-gray-900">Our Services</h2>
              <div className="relative min-h-[500px] sm:min-h-[600px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={serviceSlide}
                    initial={{ opacity: 0, x: 100 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                    className="absolute w-full max-w-7xl"
                  >
                    <div className="p-0 min-h-[400px] sm:min-h-[500px]">
                      <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-16 items-center h-full">
                        {/* Left: Image */}
                        <div className="flex justify-center order-1 lg:order-1">
                          <img 
                            src={serviceSlides[serviceSlide].image} 
                            alt={serviceSlides[serviceSlide].title} 
                            className="w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] lg:w-[360px] lg:h-[360px] object-contain rounded-2xl bg-gradient-to-br from-blue-50 to-white p-6 sm:p-8 shadow-lg" 
                          />
                        </div>
                        {/* Right: Content */}
                        <div className="space-y-4 sm:space-y-6 lg:space-y-8 flex flex-col h-full order-2 lg:order-2">
                          <motion.h3 
                            className="text-xl sm:text-2xl lg:text-4xl font-bold text-gray-900 text-center lg:text-left"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                          >
                            {serviceSlides[serviceSlide].title}
                          </motion.h3>
                          <motion.ul 
                            className="space-y-3 sm:space-y-4 lg:space-y-6 flex-1"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4 }}
                          >
                            {serviceSlides[serviceSlide].items.map((item, i) => (
                              <motion.li 
                                key={i} 
                                className="flex items-start gap-3 sm:gap-4"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + i * 0.1 }}
                              >
                                <div className="flex-shrink-0 w-3 h-3 sm:w-4 sm:h-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full mt-1.5 sm:mt-2 shadow-sm"></div>
                                <span className="text-sm sm:text-base lg:text-xl text-gray-700 leading-relaxed">{item}</span>
                              </motion.li>
                            ))}
                          </motion.ul>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
                {/* Navigation Dots */}
                <div className="absolute bottom-4 sm:bottom-8 left-1/2 transform -translate-x-1/2 flex gap-2 sm:gap-3">
                  {serviceSlides.map((_, idx) => (
                    <motion.button
                      key={idx}
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-all duration-300 ${
                        serviceSlide === idx ? 'bg-blue-600 scale-125 shadow-lg' : 'bg-blue-200 hover:bg-blue-300'
                      }`}
                      onClick={() => setServiceSlide(idx)}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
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
            className="py-12 sm:py-16 lg:py-20"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-6 sm:mb-8 lg:mb-12 text-center text-gray-900">
                What Do We Have To Offer?
              </h2>
              <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 lg:gap-10 justify-center items-stretch">
                {[
                  {
                    title: "Trained Society Manager",
                    detail:
                      "A trained manager with an ethical and professional approach available on a full-time, part-time, or assignment basis to oversee day-to-day operations of the housing society and ensure compliance with record-keeping as per the society bye-laws.",
                  },
                  {
                    title: "Professional Advisory Panel",
                    detail:
                      "A panel of qualified Accountants, Auditors, and Legal Experts to provide financial, compliance, and legal services as required by the housing society.",
                  },
                  {
                    title: "Internal Audit Services",
                    detail:
                      "Regular internal audit services to ensure transparency, financial accuracy, and regulatory compliance within the society’s operations.",
                  },
                  {
                    title: "Verified Vendor Network",
                    detail:
                      "A reliable and verified network of vendors, including plumbers, electricians, security agencies, and housekeeping staff, to maintain society infrastructure and services efficiently.",
                  },
                  {
                    title: "Technology Integration",
                    detail:
                      "Implementation of digital tools and platforms for billing, communication, complaint management, and documentation to streamline society management processes.",
                  },
                  {
                    title: "Compliance & Liaison Support",
                    detail:
                      "Assistance in filing statutory reports, liaising with government/local authorities, and ensuring adherence to applicable housing and cooperative society regulations.",
                  }
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    className="group perspective w-full max-w-xs flex-1"
                    whileHover={{ scale: 1.6, zIndex: 20 }}
                    style={{ zIndex: 1 }}
                  >
                    <div
                      className="relative w-full h-48 sm:h-56 lg:h-64 transition-transform duration-500 preserve-3d"
                      style={{ transformStyle: "preserve-3d" }}
                    >
                      {/* Front Side */}
                      <div className="absolute inset-0 flex items-center justify-center bg-blue-600 text-white rounded-xl shadow-lg text-center px-4 py-6 text-lg font-bold transition-all duration-300 backface-hidden group-hover:rotate-y-180"
                        style={{
                          backfaceVisibility: "hidden",
                          overflow: "hidden",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}>
                        <span className="block w-full truncate whitespace-normal break-words">{item.title}</span>
                      </div>
                      {/* Back Side */}
                      <div className="absolute inset-0 flex items-center justify-center bg-blue-100 text-blue-900 rounded-xl shadow-lg text-center px-4 py-6 text-base font-medium rotate-y-180 backface-hidden"
                        style={{
                          backfaceVisibility: "hidden",
                          transform: "rotateY(180deg)",
                          overflow: "auto",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}>
                        <span className="block w-full text-sm sm:text-base break-words">{item.detail}</span>
                      </div>
                    </div>
                    <style>{`
                      .perspective {
                        perspective: 1200px;
                      }
                      .preserve-3d {
                        transform-style: preserve-3d;
                      }
                      .backface-hidden {
                        backface-visibility: hidden;
                      }
                      .group:hover .preserve-3d {
                        transform: rotateY(180deg);
                      }
                      .rotate-y-180 {
                        transform: rotateY(180deg);
                      }
                    `}</style>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* How It Helps Section */}
          <motion.section 
            id="help" 
            className="py-12 sm:py-16 lg:py-20"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-6 sm:mb-8 lg:mb-12 text-center text-gray-900">How It Will Help Society?</h2>
              
              <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                {[
                  "Simplified Management of day to day operation of society with transparency and accuracy.",
                  "Timely and efficient maintenance of society premises.",
                  "Up to date and well-maintained documents, records and register of society as per the requirement of bye-laws.",
                  "Quick and time bound execution of task assigned.",
                  "Reduced workload of office bearer and managing committee.",
                  "Happy, satisfied and appreciated managing committee.",
                  "Healthy social Environment in society."
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-3 sm:gap-4 p-4 sm:p-6 bg-gray-50 rounded-xl">
                    <div className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2 sm:mt-3"></div>
                    <p className="text-sm sm:text-base lg:text-lg text-gray-700 leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* Get Started Section */}
          <motion.section 
            id="getstarted" 
            className="py-12 sm:py-16 lg:py-20 bg-gradient-to-r from-blue-600 to-blue-800"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto text-center px-4 sm:px-6">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 text-white">Ready to Get Started?</h2>
              <p className="text-base sm:text-lg lg:text-xl mb-8 sm:mb-12 max-w-3xl mx-auto text-blue-100">
                Access our comprehensive society management system and transform how your society operates
              </p>
              
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button 
                  size="lg" 
                  onClick={handleGetStarted} 
                  className="px-8 sm:px-12 py-3 sm:py-4 text-base sm:text-lg bg-white text-blue-800 hover:bg-gray-100 font-semibold rounded-full shadow-xl"
                >
                  {isAuthenticated ? 'Go to Dashboard' : 'Login to Your Account'}
                </Button>
              </motion.div>
            </div>
          </motion.section>

          {/* Contact Section */}
          <motion.section 
            id="contact" 
            className="py-12 sm:py-16 lg:py-20 bg-gray-900 text-white"
            initial="hidden" 
            whileInView="visible" 
            viewport={{ once: true, amount: 0.2 }} 
            variants={fadeInUp}
          >
            <div className="container mx-auto px-4 sm:px-6 max-w-4xl text-center">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-8 sm:mb-12">Get In Touch</h2>
              
              <div className="grid md:grid-cols-3 gap-6 sm:gap-8 mb-6 sm:mb-8">
                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-semibold text-blue-300">Address</h3>
                  <p className="text-sm sm:text-base text-gray-300">201, Dhuri Arcade, Navghar, Vasai (W), Maharashtra - 401202</p>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-semibold text-blue-300">Email</h3>
                  <a 
                    href="mailto:proficient.societymanager@gmail.com" 
                    className="text-sm sm:text-base text-blue-400 hover:text-blue-300 transition-colors break-all"
                  >
                    proficient.societymanager@gmail.com
                  </a>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-semibold text-blue-300">Phone</h3>
                  <p className="text-sm sm:text-base text-gray-300">+91 7843 000 126</p>
                  <p className="text-sm sm:text-base text-gray-300">+91 9503 449 862</p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Footer */}
          <footer
            className="bg-gray-950 text-gray-400 text-center py-6 sm:py-8 w-full"
            style={{
              position: "relative",
              left: 0,
              bottom: 0,
              width: "100%",
              zIndex: 50,
            }}
          >
            <div className="container mx-auto px-4 sm:px-6">
              <p className="text-sm sm:text-base">&copy; 2025 Proficient Manager. All rights reserved.</p>
            </div>
          </footer>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Index;
