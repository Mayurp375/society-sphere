import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ContactForm } from '@/components/contact/ContactForm';
import { motion, AnimatePresence } from 'framer-motion';

// Sidebar navigation items (now header nav)
const sections = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'services', label: 'Services' },
  { id: 'value', label: 'Value' },
  { id: 'help', label: 'How It Helps' },
  { id: 'getstarted', label: 'Get Started' },
  { id: 'contact', label: 'Contact' },
];

const serviceSlides = [
  {
    title: "FINANCIAL MANAGEMENT",
    image: "/Images/financal management.png",
    items: [
      "Distribution of maintenance bills, collection of dues and maintaining records of the society on timely basis.",
      "Maintaining bank records of deposits and payments.",
      "Maintaining records of fixed deposits, its certificates & timely renewal of the same.",
      "Maintaining up to date records of day to day income and expenditure of the society.",
      "Any other specific task as per society's requirement.",
    ],
  },
  {
    title: "MAINTENANCE",
    image: "/Images/maintenence.png",
    items: [
      "Supervising maintenance work as and when required. Updating their progress to the office bearer.",
      "Supervision of society premises on regular intervals, identifying and informing (if any) urgent work to be done to the office bearers of society.",
      "Safe guarding assets of the society given in custody.",
      "Any other specific task as per society's requirement.",
    ],
  },
  {
    title: "ADMINISTRATIVE SERVICES",
    image: "/Images/administrative service.png",
    items: [
      "Maintaining the records and register of Society as per the bye-laws.",
      "Coordinating with auditors/accountants or local authority as per requirement.",
      "Supervision of work, maintaining of attendance and salary records of employees.",
      "Maintaining vendor's records and their details.",
      "Circulating circular and notice related to society affairs among the members.",
      "Updating and reporting to the office bearer of society about day to day operations at regular intervals or on demand.",
      "Any other specific task as per society's requirement.",
    ],
  },
];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeSection, setActiveSection] = useState('hero');
  const [openServiceIdx, setOpenServiceIdx] = useState<number | null>(null);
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
    visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
  };

  return (
    <div className="min-h-screen bg-background font-sans text-gray-800 flex flex-col relative">
      {/* Watermark (behind content) */}
      <div
        style={{
          position: 'fixed',
          zIndex: 0, // Lower than all content
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          userSelect: 'none',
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
            opacity: 0.12, // Lower opacity for subtlety
            transform: 'translate(-50%, -50%)',
            filter: 'blur(1px)',
          }}
        />
      </div>

      {/* Header Navigation (Bubble style) */}
      <header className="w-full fixed top-0 left-0 z-30 bg-blue-950 flex items-center justify-between py-4 px-4 md:px-12 shadow-md">
        {/* Logo or brand (optional, can remove if not needed) */}
        <div className="flex items-center gap-2">
          <img src="/Images/logo.png" alt="Logo" className="w-10 h-10 rounded-full" />
          <span className="text-white font-bold text-lg hidden sm:inline">Proficient</span>
        </div>
        <nav className="flex gap-4 md:gap-6">
          {sections.map((sec) => (
            <button
              key={sec.id}
              onClick={() => scrollToSection(sec.id)}
              className={`px-4 py-2 flex items-center justify-center rounded-full transition-all duration-200 text-base font-semibold shadow-lg border-2 focus:outline-none focus:ring-2 focus:ring-blue-400
                ${activeSection === sec.id ? 'bg-white text-blue-900 border-blue-800 scale-110' : 'bg-blue-800 text-white border-blue-900 hover:bg-blue-900'}`}
              aria-label={sec.label}
            >
              {sec.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-16 relative z-10">
        <AnimatePresence>
          {/* Hero Section */}
          <motion.section
            id="hero"
            className="bg-blue-900 text-white py-12 md:py-20"
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-center gap-10">
              {/* Right: Image */}
              <div className="flex-1 flex justify-center md:justify-end">
                <img
                  src="/Images/main.png"
                  alt="Professional Society Management"
                  className="rounded-xl shadow-lg object-cover"
                  style={{ width: '30cm', height: '20cm', maxWidth: '100%', maxHeight: '100%' }}
                />
              </div>
              {/* Left: Text */}
              <div className="flex-1 flex flex-col items-start md:items-start text-left">
                <motion.h1
                  className="text-4xl md:text-5xl font-bold mb-4"
                  initial={{ opacity: 0, y: -30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.7 }}
                >
                  Professional, <br />
                  Ethical & Efficient <br />
                  Society Management
                </motion.h1>
                <motion.p
                  className="text-lg mb-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.7 }}
                >
                  Dedicated solutions for Co-operative Housing Societies
                </motion.p>
                {/* Transparent Contact Form (replaces popup) */}
                <motion.div
                  className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-xl shadow-lg p-6 mt-4"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.7 }}
                >
                  <h3 className="text-2xl font-bold text-blue-900 mb-4">Contact Us</h3>
                  <ContactForm />
                </motion.div>
              </div>
            </div>
          </motion.section>

          {/* About Us */}
          <motion.section
            id="about"
            className="py-16 bg-gray-100"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-4xl">
              <h2 className="text-3xl font-bold mb-4">About Us</h2>
              <p className="text-lg leading-relaxed bold mb-4">
                Proficient is an Initiative by young professionals and
                entrepreneurs who have successfully handled cooperative
                society's affairs in the position of the office
                bearers and the members of the managing committee
                in their respective co-operative societies.
              </p>
              <p className="text-lg leading-relaxed bold mb-4">
                We realized the need for dedicated services that can
                share the responsibility of management of society's
                records and day by day affairs. Therefore, we developed
                a model and implemented our plan on a pilot project
                basis in order to put an end to the conventional
                approach adapted by various housing societies.
              </p>
              <p className="text-lg leading-relaxed bold mb-4">
                The success of the pilot project led to the thought of
                implementing the same on a larger scale to share the
                benefit with other housing societies and create
                employment opportunities for youngsters and
                deserving candidates.
              </p>
              <p className="text-lg leading-relaxed bold mb-4">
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
          </motion.section>

          {/* Services Offered */}
          <motion.section
            id="services"
            className="py-16"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6">
              <h2 className="text-3xl font-bold text-center mb-12">Our Services</h2>
              <div className="flex flex-col items-center">
                <ServiceSliderCard
                  slide={serviceSlides[serviceSlide]}
                  slideIndex={serviceSlide}
                  totalSlides={serviceSlides.length}
                  onPrev={() => setServiceSlide((prev) => (prev === 0 ? serviceSlides.length - 1 : prev - 1))}
                  onNext={() => setServiceSlide((prev) => (prev === serviceSlides.length - 1 ? 0 : prev + 1))}
                />
                <div className="flex gap-2 mt-4">
                  {serviceSlides.map((_, idx) => (
                    <button
                      key={idx}
                      className={`w-3 h-3 rounded-full ${serviceSlide === idx ? 'bg-blue-800' : 'bg-blue-200'}`}
                      onClick={() => setServiceSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Value Proposition */}
          <motion.section
            id="value"
            className="bg-blue-100 py-16"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-5xl">
              <h2 className="text-3xl font-bold mb-6 text-center">WHAT DO WE HAVE TO OFFER?</h2>
              <ul className="list-disc list-inside space-y-3 text-lg">
                <li>A trained manager with ethical and professional approach on full time, part time and assignment basis to manage day to day operation of housing society along with maintaining records and register as per bye laws.</li>
                <li>Panel of Accountants, Auditors and Lawyers for providing required service to housing society.</li>
                <li>Internal Audit Service for Housing Society.</li>
                <li>Network of vendors (Plumbers, Electrician, Security agency etc.) for maintenance of housing society.</li>
              </ul>
            </div>
          </motion.section>

          {/* How It Helps */}
          <motion.section
            id="help"
            className="py-16 bg-white"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-4xl">
              <h2 className="text-3xl font-bold mb-6 text-center">HOW IT WILL HELP SOCIETY?</h2>
              <ul className="list-disc list-inside space-y-3 text-lg">
                <li>Simplified Management of day to day operation of society with transparency and accuracy.</li>
                <li>Timely and efficient maintenance of society premises.</li>
                <li>Up to date and well-maintained documents, records and register of society as per the requirement of bye-laws.</li>
                <li>Quick and time bound execution of task assigned.</li>
                <li>Reduced workload of office bearer and managing committee.</li>
                <li>Happy, satisfied and appreciated managing committee.</li>
                <li>Healthy social Environment in society.</li>
              </ul>
            </div>
          </motion.section>

          {/* Login Section */}
          <motion.section
            id="getstarted"
            className="py-16 bg-blue-50"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto text-center px-6">
              <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
              <p className="text-lg mb-8 max-w-2xl mx-auto">
                Access our comprehensive society management system
              </p>
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button size="lg" onClick={handleGetStarted} className="px-8 py-3 text-lg">
                  {isAuthenticated ? 'Go to Dashboard' : 'Login to Your Account'}
                </Button>
              </motion.div>
            </div>
          </motion.section>

          {/* Contact Section */}
          <motion.section
            id="contact"
            className="bg-gray-100 py-16"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeInUp}
          >
            <div className="container mx-auto px-6 max-w-3xl text-center">
              <h2 className="text-3xl font-bold mb-4">Get In Touch</h2>
              <p className="mb-4">201, Dhuri Arcade, Navghar, Vasai (W), Maharashtra - 401202</p>
              <p className="mb-2">Email: <a href="mailto:proficient.societymanager@gmail.com" className="text-blue-700 hover:underline">proficient.societymanager@gmail.com</a></p>
              <p className="mb-6">Phone: +91 7843 000 126 / +91 9503 449 862</p>
            </div>
          </motion.section>

          {/* Footer */}
          <footer className="bg-blue-900 text-white text-center py-4">
            <p>&copy; 2025 Proficient Manager. All rights reserved.</p>
          </footer>
        </AnimatePresence>
      </main>
    </div>
  );
};

type ServiceBranchingCardProps = {
  title: string;
  items: string[];
  delay?: number;
  open: boolean;
  onToggle: () => void;
};

const ServiceBranchingCard: React.FC<ServiceBranchingCardProps> = ({ title, items, delay = 0, open, onToggle }) => {
  return (
    <motion.div
      className="bg-white shadow p-6 rounded-xl cursor-pointer"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0, transition: { delay, duration: 0.7 } }}
      whileHover={{ scale: 1.03, boxShadow: "0 8px 32px rgba(0,0,0,0.08)" }}
      onClick={onToggle}
      tabIndex={0}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onToggle(); }}
      aria-expanded={open}
      role="button"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold mb-3">{title}</h3>
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="ml-2 text-blue-700"
        >
          ▶
        </motion.span>
      </div>
      <AnimatePresence>
        {open && (
          <motion.ul
            className="space-y-2 text-sm mt-2"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            {items.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
              >
                {item}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

type ServiceSliderCardProps = {
  slide: { title: string; items: string[]; image: string };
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
  onNext,
}) => {
  return (
    <motion.div
      className="bg-white shadow p-6 rounded-xl w-full max-w-md relative"
      key={slide.title}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={onPrev}
          aria-label="Previous"
          className="text-blue-700 px-2 py-1 rounded-full hover:bg-blue-100 transition-colors"
        >
          &#8592;
        </button>
        <h3 className="text-xl font-semibold">{slide.title}</h3>
        <button
          onClick={onNext}
          aria-label="Next"
          className="text-blue-700 px-2 py-1 rounded-full hover:bg-blue-100 transition-colors"
        >
          &#8594;
        </button>
      </div>
      
      {/* Service Image */}
      <div className="mb-4 flex justify-center">
        <img
          src={slide.image}
          alt={slide.title}
          className="w-32 h-32 object-contain rounded-lg"
        />
      </div>
      
      <ul className="space-y-2 text-sm mt-2">
        {slide.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      <div className="absolute bottom-4 right-4 text-xs text-gray-400">
        {slideIndex + 1} / {totalSlides}
      </div>
    </motion.div>
  );
};

export default Index;
