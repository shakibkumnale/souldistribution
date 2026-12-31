'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Phone, MapPin, Mail, Clock, ArrowRight } from 'lucide-react';
import { useFormDraft } from '@/lib/use-form-draft';

const EMPTY_FORM = {
  name: '',
  email: '',
  subject: '',
  enquiryType: '',
  message: '',
};

const ContactForm = () => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [dirty, setDirty] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitStatus, setSubmitStatus] = useState(null);

  const { restoredAt, clearDraft, isSubmitting, guardSubmit } = useFormDraft({
    key: 'contact-form',
    values: formData,
    dirty,
    onRestore: (draft) => {
      setFormData((prev) => ({ ...prev, ...draft }));
      setDirty(true);
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setDirty(true);
    if (errorMessage) setErrorMessage('');
  };

  const handleSelectChange = (value) => {
    setFormData((prev) => ({ ...prev, enquiryType: value }));
    setDirty(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedEmail = formData.email.trim();
    if (!formData.name.trim() || !formData.subject.trim() || !formData.message.trim()) {
      setErrorMessage('Please fill in your name, subject, and message.');
      setSubmitStatus('error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      setSubmitStatus('error');
      return;
    }

    await guardSubmit(async () => {
      try {
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=shakibkumnali@gmail.com&su=${encodeURIComponent(formData.subject.trim())}&body=${encodeURIComponent(`Name: ${formData.name.trim()}\nEmail: ${trimmedEmail}\nEnquiry Type: ${formData.enquiryType}\n\n${formData.message.trim()}`)}`;
        const popup = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
        if (!popup) {
          // Popup blocked: keep draft intact so user input is never lost.
          setErrorMessage('Your browser blocked the compose tab. Your draft is saved — allow popups or email shakibkumnali@gmail.com directly.');
          setSubmitStatus('error');
          return;
        }
        clearDraft();
        setFormData(EMPTY_FORM);
        setDirty(false);
        setSubmitStatus('success');
      } catch {
        setErrorMessage('Could not open your email client. Your message draft has been preserved.');
        setSubmitStatus('error');
      }
    });
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="text-center cb-ocean p-8 sm:p-12">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-3">Contact Us</h1>
          <p className="text-lg cb-muted max-w-2xl mx-auto">
            Have questions about our services? Get in touch with our team for support and distribution guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="cb-tile cb-sky p-5">
            <h2 className="flex items-center font-bold mb-1.5">
              <Phone className="h-4 w-4 mr-2" aria-hidden="true" />
              Phone
            </h2>
            <p className="font-semibold">+91 8291121080</p>
            <p className="text-xs cb-faint mt-1">Available 24/7*</p>
          </div>

          <div className="cb-tile cb-mint p-5">
            <h2 className="flex items-center font-bold mb-1.5">
              <Mail className="h-4 w-4 mr-2" aria-hidden="true" />
              Email
            </h2>
            <p className="font-semibold">shakibkumnali@gmail.com</p>
            <p className="text-xs cb-faint mt-1">Response within 24 hours</p>
          </div>

          <div className="cb-tile cb-lemon p-5">
            <h2 className="flex items-center font-bold mb-1.5">
              <MapPin className="h-4 w-4 mr-2" aria-hidden="true" />
              Location
            </h2>
            <p className="font-semibold">Thane, Maharashtra</p>
            <p className="text-xs cb-faint mt-1">India</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="cb-pane p-6 sm:p-8">
            <h2 className="text-2xl font-bold mb-2">Send Us A Message</h2>
            <p className="cb-muted text-sm mb-6">
              Fill out the form below and our team will get back to you as soon as possible.
            </p>

            {restoredAt ? (
              <div className="mb-4 flex items-center justify-between rounded-[12px] bg-[var(--cb-well)] px-3.5 py-2 text-xs cb-muted">
                <span>Unsaved draft restored.</span>
                <button
                  type="button"
                  onClick={() => {
                    clearDraft();
                    setFormData(EMPTY_FORM);
                    setDirty(false);
                  }}
                  className="font-semibold underline underline-offset-2 hover:text-[var(--cb-text)]"
                >
                  Discard
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="name">Your Name</Label>
                <input
                  id="name"
                  name="name"
                  className="cb-input"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Enter your full name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="cb-input"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Enter your email"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="subject">Subject</Label>
                <input
                  id="subject"
                  name="subject"
                  className="cb-input"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  placeholder="Enter message subject"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enquiryType">Enquiry Type</Label>
                <Select onValueChange={handleSelectChange} value={formData.enquiryType}>
                  <SelectTrigger id="enquiryType" className="cb-input">
                    <SelectValue placeholder="Select enquiry type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="distribution">Music Distribution</SelectItem>
                    <SelectItem value="youtube">YouTube OAC</SelectItem>
                    <SelectItem value="support">Technical Support</SelectItem>
                    <SelectItem value="payments">Payments &amp; Royalties</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="message">Your Message</Label>
                <textarea
                  id="message"
                  name="message"
                  className="cb-input min-h-[120px] py-3"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  placeholder="Enter your message"
                  rows={5}
                />
              </div>

              <button type="submit" disabled={isSubmitting} className="cb-btn cb-btn-ink w-full h-11 disabled:opacity-60">
                <span>{isSubmitting ? 'Opening Draft...' : 'Send Message'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {submitStatus === 'success' ? (
                <div role="status" className="p-3 rounded-[12px] bg-[var(--cb-up-soft)] text-[var(--cb-up)] text-sm font-medium">
                  Your message draft opened in Gmail. We&apos;ll get back to you soon!
                </div>
              ) : null}

              {submitStatus === 'error' ? (
                <div role="alert" className="p-3 rounded-[12px] bg-[var(--cb-down-soft)] text-[var(--cb-down)] text-sm font-medium">
                  {errorMessage || 'There was an error sending your message. Please try again.'}
                </div>
              ) : null}
            </form>
          </div>

          <div className="cb-pane p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-5">Frequently Asked Questions</h2>
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold mb-1">How long does it take to distribute my music?</h3>
                  <p className="cb-muted text-sm">
                    Once approved, your music will go live on all platforms within 2-3 business days. Some stores may take up to 7 days.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold mb-1">How do I get a YouTube OAC?</h3>
                  <p className="cb-muted text-sm">
                    Purchase our YouTube OAC plan, and we&apos;ll handle verification for you. You need at least 1 release live on platforms.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold mb-1">When will I receive my royalties?</h3>
                  <p className="cb-muted text-sm">
                    Royalties are paid out monthly, typically following the 2-month store reporting cycle.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold mb-1">Can I switch distributors if I already have music on platforms?</h3>
                  <p className="cb-muted text-sm">
                    Yes, we can help you migrate your catalog cleanly using existing ISRCs and UPCs.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[16px] bg-[var(--cb-well)] p-4 flex items-start gap-3">
              <Clock className="h-5 w-5 text-[var(--cb-primary)] mt-0.5 flex-none" aria-hidden="true" />
              <div>
                <h3 className="font-semibold text-sm mb-1">Response Times</h3>
                <p className="cb-muted text-xs leading-relaxed">
                  We aim to respond to all inquiries within 24 hours. Mention &quot;Urgent&quot; in the subject line for release issues.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactForm; 