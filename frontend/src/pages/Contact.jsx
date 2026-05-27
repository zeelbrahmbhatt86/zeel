import React from "react";
import { Phone, MapPin, Mail, Clock } from "lucide-react";

export default function Contact() {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16" data-testid="contact-page">
      <div className="overline mb-3">Reach out</div>
      <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl mb-12">Visit, call, or write.</h1>
      <div className="grid lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <Card icon={MapPin} title="Showroom" testid="contact-address">
            B-3, Vijay Plaza, 132ft Ring Road,<br />Ahmedabad, Gujarat
          </Card>
          <Card icon={Phone} title="Phone" testid="contact-phone">
            <a href="tel:9737668832" className="text-[#D4AF37] text-2xl font-display">9737668832</a>
            <div className="text-xs text-white/50 mt-1">Mon–Sat · 10 AM – 9 PM</div>
          </Card>
          <Card icon={Mail} title="Email" testid="contact-email">
            <a href="mailto:shop@mahakalifoam.com" className="text-[#D4AF37]">shop@mahakalifoam.com</a>
          </Card>
          <Card icon={Clock} title="Hours" testid="contact-hours">
            Monday – Saturday · 10:00 AM – 9:00 PM<br />Sunday · By Appointment
          </Card>
        </div>
        <div className="surface-card aspect-square overflow-hidden">
          <iframe
            title="Showroom Map"
            src="https://www.google.com/maps?q=B-3+Vijay+Plaza+132ft+Ring+Road+Ahmedabad&output=embed"
            className="w-full h-full grayscale-[0.4] opacity-90"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, children, testid }) {
  return (
    <div className="surface-card p-8 flex gap-6" data-testid={testid}>
      <div className="w-12 h-12 flex items-center justify-center border border-[#D4AF37]/40 shrink-0">
        <Icon size={20} className="text-[#D4AF37]" />
      </div>
      <div>
        <div className="overline mb-3">{title}</div>
        <div className="text-white/85 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
