import { Link } from 'react-router-dom';
import { Store, Mail, Phone, MapPin } from 'lucide-react';

const footerLinks = {
  'Company': [
    { label: 'About Us', href: '/about' },
    { label: 'Careers', href: '/careers' },
    { label: 'Press', href: '/press' },
    { label: 'Investor Relations', href: '/investors' },
  ],
  'Help': [
    { label: 'FAQ', href: '/faq' },
    { label: 'Returns Policy', href: '/returns' },
    { label: 'Shipping Info', href: '/shipping' },
    { label: 'Track Order', href: '/track' },
    { label: 'Contact Us', href: '/contact' },
  ],
  'Sell': [
    { label: 'Sell on ShopEZ', href: '/seller/apply' },
    { label: 'Seller Dashboard', href: '/seller/dashboard' },
    { label: 'Seller Guidelines', href: '/seller/guidelines' },
    { label: 'Advertise', href: '/advertise' },
  ],
  'Legal': [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Cookie Policy', href: '/cookies' },
    { label: 'Accessibility', href: '/accessibility' },
  ],
};

const paymentIcons = ['💳 Visa', '💳 Mastercard', '💰 UPI', '📱 PhonePe', '🏦 Net Banking', '💵 COD'];

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300 mt-16">
      {/* Main footer */}
      <div className="container-app py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
          {/* Brand column */}
          <div className="col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Store size={20} className="text-white" />
              </div>
              <span className="font-display font-bold text-xl text-white">
                Shop<span className="text-orange-500">EZ</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              India's most trusted online shopping destination. Millions of products, unbeatable prices.
            </p>

            {/* Contact */}
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-400">
                <Phone size={14} className="text-orange-500" />
                <span>1800-202-7777 (Toll Free)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Mail size={14} className="text-orange-500" />
                <span>support@shopez.com</span>
              </div>
              <div className="flex items-start gap-2 text-slate-400">
                <MapPin size={14} className="text-orange-500 mt-0.5 shrink-0" />
                <span>ShopEZ Pvt. Ltd., Mumbai, Maharashtra 400001</span>
              </div>
            </div>

            {/* Social links */}
            <div className="flex items-center gap-3 mt-5">
              {['Facebook', 'Twitter', 'Instagram', 'Youtube'].map((platform, i) => (
                <a
                  key={i}
                  href="#"
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-orange-500 flex items-center justify-center transition-all duration-200 hover:scale-105 text-xs font-semibold text-white"
                >
                  {platform}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <h4 className="font-semibold text-white text-sm mb-4">{section}</h4>
              <ul className="space-y-2.5">
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      to={href}
                      className="text-sm text-slate-400 hover:text-orange-400 transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter */}
        <div className="mt-10 pt-8 border-t border-slate-800">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h4 className="font-semibold text-white">Stay in the loop</h4>
              <p className="text-sm text-slate-400 mt-0.5">Get deals, new arrivals & updates in your inbox</p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <input
                type="email"
                placeholder="Enter your email…"
                className="flex-1 md:w-72 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all"
              />
              <button className="btn-primary btn-sm whitespace-nowrap">Subscribe</button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-slate-800 py-5">
        <div className="container-app flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ShopEZ Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {paymentIcons.map((icon) => (
              <span key={icon} className="px-2 py-1 bg-slate-800 rounded text-slate-400">
                {icon}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
