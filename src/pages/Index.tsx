import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ContactForm } from '@/components/contact/ContactForm';

// Add Framer Motion for animation
import { motion } from 'framer-motion';

// Sidebar navigation items
const sections = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'services', label: 'Services' },
  { id: 'value', label: 'Value' },
  { id: 'help', label: 'How It Helps' },
  { id: 'getstarted', label: 'Get Started' },
  { id: 'contact', label: 'Contact' },
];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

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

  const openContactPopup = () => {
    setIsContactOpen(true);
  };

  // Animation variants
  const fadeInUp = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
  };

  return (
    <div className="min-h-screen bg-background font-sans text-gray-800 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col fixed top-0 left-0 h-full w-56 bg-blue-950 text-white z-30 shadow-lg">
        <div className="py-8 px-6 text-2xl font-bold tracking-wide border-b border-blue-800">
          Proficient
        </div>
        <nav className="flex-1 flex flex-col gap-2 mt-8">
          {sections.map((sec) => (
            <button
              key={sec.id}
              onClick={() => scrollToSection(sec.id)}
              className={`text-left px-6 py-3 rounded-l-full transition-all duration-200 ${
                activeSection === sec.id
                  ? 'bg-blue-800 font-semibold shadow'
                  : 'hover:bg-blue-900'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-0 md:ml-56">
        {/* Hero Section */}
        <motion.section
          id="hero"
          className="bg-blue-900 text-white py-20"
          initial="hidden"
          animate="visible"
          variants={fadeInUp}
        >
          <div className="container mx-auto text-center px-6">
            <motion.h1
              className="text-4xl md:text-5xl font-bold mb-4"
              initial={{ opacity: 0, y: -30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
            >
              Professional, Ethical & Efficient Society Management
            </motion.h1>
            <motion.p
              className="text-lg mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
            >
              Dedicated solutions for Co-operative Housing Societies
            </motion.p>
            <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
              <DialogTrigger asChild>
                <motion.button
                  onClick={openContactPopup}
                  className="bg-white text-blue-900 px-6 py-2 rounded-full font-semibold shadow-lg hover:bg-gray-100 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                >
                  Contact Us
                </motion.button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Contact Us</DialogTitle>
                </DialogHeader>
                <ContactForm onSuccess={() => setIsContactOpen(false)} />
              </DialogContent>
            </Dialog>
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
              society’s affairs in the position of the office
              bearers and the members of the managing committee
              in their respective co-operative societies.
            </p>
            <p className="text-lg leading-relaxed bold mb-4">
              We realized the need for dedicated services that can
              share the responsibility of management of society’s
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
            <motion.div
              className="grid md:grid-cols-3 gap-8"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={{
                hidden: {},
                visible: {
                  transition: { staggerChildren: 0.15 },
                },
              }}
            >
              <motion.div variants={fadeInUp} className="bg-white shadow p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">FINANCIAL MANAGEMENT</h3>
                <ul className="list-disc list-inside space-y-2 text-sm">
                  <li>Distribution of maintenance bills, collection of dues and maintaining records of the society on timely basis.</li>
                  <li>Maintaining bank records of deposits and payments.</li>
                  <li>Maintaining records of fixed deposits, its certificates & timely renewal of the same.</li>
                  <li>Maintaining up to date records of day to day income and expenditure of the society.</li>
                  <li>Any other specific task as per society’s requirement.</li>
                </ul>
              </motion.div>

              <motion.div variants={fadeInUp} className="bg-white shadow p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">MAINTENANCE</h3>
                <ul className="list-disc list-inside space-y-2 text-sm">
                  <li>Supervising maintenance work as and when required. Updating their progress to the office bearer.</li>
                  <li>Supervision of society premises on regular intervals, identifying and informing (if any) urgent work to be done to the office bearers of society.</li>
                  <li>Safe guarding assets of the society given in custody.</li>
                  <li>Any other specific task as per society’s requirement.</li>
                </ul>
              </motion.div>

              <motion.div variants={fadeInUp} className="bg-white shadow p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">ADMINISTRATIVE SERVICES</h3>
                <ul className="list-disc list-inside space-y-2 text-sm">
                  <li>Maintaining the records and register of Society as per the bye-laws.</li>
                  <li>Coordinating with auditors/accountants or local authority as per requirement.</li>
                  <li>Supervision of work, maintaining of attendance and salary records of employees.</li>
                  <li>Maintaining vendor’s records and their details.</li>
                  <li>Circulating circular and notice related to society affairs among the members.</li>
                  <li>Updating and reporting to the office bearer of society about day to day operations at regular intervals or on demand.</li>
                  <li>Any other specific task as per society’s requirement.</li>
                </ul>
              </motion.div>
            </motion.div>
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
      </main>
    </div>
  );
};

export default Index;
