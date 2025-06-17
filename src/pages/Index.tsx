
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ContactForm } from '@/components/contact/ContactForm';
import { motion } from 'framer-motion';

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

  const openContactPopup = () => {
    setIsContactOpen(true);
  };

  // Animation variants
  const fadeInUp = {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0 },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const floatingAnimation = {
    y: [0, -10, 0],
  };

  const scaleOnHover = {
    scale: 1.05,
  };

  return (
    <div className="min-h-screen bg-background font-sans text-gray-800">
      {/* Hero Section */}
      <motion.section
        className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white py-20 relative overflow-hidden"
        initial="hidden"
        animate="visible"
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        {/* Floating background elements */}
        <motion.div
          className="absolute top-10 right-10 w-32 h-32 bg-white opacity-10 rounded-full"
          animate={floatingAnimation}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 left-20 w-24 h-24 bg-white opacity-5 rounded-full"
          animate={floatingAnimation}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
        />
        
        <div className="container mx-auto text-center px-6 relative z-10">
          <motion.h1
            className="text-4xl md:text-6xl font-bold mb-4"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
          >
            Professional Society Management
          </motion.h1>
          <motion.p
            className="text-lg md:text-xl mb-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Dedicated solutions for Co-operative Housing Societies
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
          >
            <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
              <DialogTrigger asChild>
                <motion.button
                  onClick={openContactPopup}
                  className="bg-white text-blue-900 px-8 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={scaleOnHover}
                  whileTap={{ scale: 0.95 }}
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
          </motion.div>
        </div>
      </motion.section>

      {/* About Us */}
      <motion.section
        className="py-16 bg-gray-50"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto px-6 max-w-4xl">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-6 text-center"
            variants={fadeInUp}
          >
            About Us
          </motion.h2>
          <motion.div
            className="space-y-4"
            variants={staggerContainer}
          >
            <motion.p
              className="text-lg leading-relaxed text-center"
              variants={fadeInUp}
            >
              Proficient is an initiative by young professionals who have effectively managed 
              co-operative societies as committee members.
            </motion.p>
            <motion.p
              className="text-lg leading-relaxed text-center"
              variants={fadeInUp}
            >
              Our managers operate on full-time, part-time, or assignment basis to support 
              seamless, transparent, and efficient management.
            </motion.p>
          </motion.div>
        </div>
      </motion.section>

      {/* Services Offered */}
      <motion.section
        className="py-16 bg-white"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainer}
      >
        <div className="container mx-auto px-6">
          <motion.h2
            className="text-3xl md:text-4xl font-bold text-center mb-12"
            variants={fadeInUp}
          >
            Our Services
          </motion.h2>
          
          <motion.div
            className="grid md:grid-cols-3 gap-8"
            variants={staggerContainer}
          >
            <motion.div
              className="bg-white shadow-lg p-6 rounded-xl border border-gray-100"
              variants={fadeInUp}
              whileHover={{ y: -10, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
              transition={{ duration: 0.3 }}
            >
              <h3 className="text-xl font-semibold mb-4 text-blue-800">Financial Management</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Billing, dues collection & record keeping</li>
                <li>• Bank deposit and payment tracking</li>
                <li>• FD certificates and renewals</li>
                <li>• Daily income & expense tracking</li>
              </ul>
            </motion.div>

            <motion.div
              className="bg-white shadow-lg p-6 rounded-xl border border-gray-100"
              variants={fadeInUp}
              whileHover={{ y: -10, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
              transition={{ duration: 0.3 }}
            >
              <h3 className="text-xl font-semibold mb-4 text-blue-800">Maintenance</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Supervision of society repairs and works</li>
                <li>• Routine premise checks & alerts</li>
                <li>• Asset safety management</li>
              </ul>
            </motion.div>

            <motion.div
              className="bg-white shadow-lg p-6 rounded-xl border border-gray-100"
              variants={fadeInUp}
              whileHover={{ y: -10, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
              transition={{ duration: 0.3 }}
            >
              <h3 className="text-xl font-semibold mb-4 text-blue-800">Administrative Services</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Record and register maintenance</li>
                <li>• Coordination with auditors</li>
                <li>• Employee attendance & payroll</li>
                <li>• Vendor data handling</li>
              </ul>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* Value Proposition */}
      <motion.section
        className="bg-gradient-to-r from-blue-50 to-blue-100 py-16"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto px-6 max-w-5xl">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-8 text-center"
            variants={fadeInUp}
          >
            What We Offer
          </motion.h2>
          <motion.div
            className="grid md:grid-cols-2 gap-6"
            variants={staggerContainer}
          >
            <motion.div
              className="bg-white p-6 rounded-lg shadow-md"
              variants={fadeInUp}
              whileHover={scaleOnHover}
            >
              <p className="text-lg">Trained managers on assignment/part-time/full-time basis</p>
            </motion.div>
            <motion.div
              className="bg-white p-6 rounded-lg shadow-md"
              variants={fadeInUp}
              whileHover={scaleOnHover}
            >
              <p className="text-lg">Panel of Accountants, Auditors, Lawyers</p>
            </motion.div>
            <motion.div
              className="bg-white p-6 rounded-lg shadow-md"
              variants={fadeInUp}
              whileHover={scaleOnHover}
            >
              <p className="text-lg">Internal audit services for societies</p>
            </motion.div>
            <motion.div
              className="bg-white p-6 rounded-lg shadow-md"
              variants={fadeInUp}
              whileHover={scaleOnHover}
            >
              <p className="text-lg">Vendor network: Plumbers, Electricians, Security</p>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* Benefits */}
      <motion.section
        className="py-16 bg-white"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto px-6 max-w-4xl">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-8 text-center"
            variants={fadeInUp}
          >
            How It Helps Your Society
          </motion.h2>
          <motion.div
            className="space-y-4"
            variants={staggerContainer}
          >
            {[
              "Transparent and simplified day-to-day operations",
              "Timely and efficient maintenance execution",
              "Accurate record keeping as per bye-laws",
              "Reduces burden on committee members",
              "Promotes a healthy and cooperative living environment"
            ].map((benefit, index) => (
              <motion.div
                key={index}
                className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg"
                variants={fadeInUp}
                whileHover={{ x: 10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <p className="text-lg">{benefit}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* Get Started Section */}
      <motion.section
        className="py-16 bg-gradient-to-r from-blue-600 to-blue-800 text-white"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto text-center px-6">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-6"
            variants={fadeInUp}
          >
            Ready to Get Started?
          </motion.h2>
          <motion.p
            className="text-lg mb-8 max-w-2xl mx-auto"
            variants={fadeInUp}
          >
            Access our comprehensive society management system
          </motion.p>
          <motion.div
            variants={fadeInUp}
            whileHover={scaleOnHover}
          >
            <Button
              size="lg"
              onClick={handleGetStarted}
              className="px-8 py-3 text-lg bg-white text-blue-800 hover:bg-gray-100"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Login to Your Account'}
            </Button>
          </motion.div>
        </div>
      </motion.section>

      {/* Contact Section */}
      <motion.section
        className="bg-gray-100 py-16"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-6"
            variants={fadeInUp}
          >
            Get In Touch
          </motion.h2>
          <motion.div
            className="space-y-3"
            variants={staggerContainer}
          >
            <motion.p className="text-lg" variants={fadeInUp}>
              201, Dhuri Arcade, Navghar, Vasai (W), Maharashtra - 401202
            </motion.p>
            <motion.p variants={fadeInUp}>
              Email: <a href="mailto:proficient.societymanager@gmail.com" className="text-blue-700 hover:underline">proficient.societymanager@gmail.com</a>
            </motion.p>
            <motion.p variants={fadeInUp}>
              Phone: +91 7843 000 126 / +91 9503 449 862
            </motion.p>
          </motion.div>
        </div>
      </motion.section>

      {/* Footer */}
      <motion.footer
        className="bg-blue-900 text-white text-center py-6"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <p>&copy; 2025 Proficient Manager. All rights reserved.</p>
      </motion.footer>
    </div>
  );
};

export default Index;
