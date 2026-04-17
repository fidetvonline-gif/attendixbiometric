import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, BookOpen, Fingerprint, Users, ShieldCheck, Clock, Mail, Phone, MessageSquare } from 'lucide-react';

export default function Help() {
  const navigate = useNavigate();

  const faqs = [
    {
      question: "How does the biometric attendance work?",
      answer: "Attendix uses your device's built-in biometric hardware (fingerprint scanner or FaceID) via the WebAuthn API. When you register, your device creates a secure credential. During check-in, the system verifies this credential to confirm your identity without ever storing your actual biometric data on our servers."
    },
    {
      question: "Why can't I use the scanner in the preview window?",
      answer: "For security reasons, browsers block biometric requests inside iframes (the preview window). You must click the 'Open in new tab' button at the top right of the screen to use the fingerprint scanner."
    },
    {
      question: "Can I check in for a friend?",
      answer: "No. Since the system requires a physical biometric scan on the student's own registered device, it is virtually impossible to proxy attendance for someone else."
    },
    {
      question: "What should I do if my fingerprint isn't recognized?",
      answer: "Ensure your finger is clean and dry. If it still fails, you may need to re-register your device on the 'Student Registration' page. Note that you must use the same device you registered with."
    },
    {
      question: "How do I export attendance data?",
      answer: "Lecturers can export attendance for any session as a CSV file. Go to the session page, select the target department (or 'All'), and click the 'Export to CSV' button."
    },
    {
      question: "What is 'AI Insights'?",
      answer: "AI Insights uses the Gemini AI model to analyze student attendance patterns. It predicts which students are at risk of falling behind and provides lecturers with actionable advice to help improve student success."
    },
    {
      question: "Can an administrator manage all classes?",
      answer: "Yes. Administrators have a global view of the system and can manage classes, view history, and access analytics for any lecturer's course to ensure institutional oversight."
    }
  ];

  return (
    <div className="flex flex-col flex-1 py-10 space-y-10 max-w-4xl mx-auto w-full">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-2">
          <HelpCircle className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">Help & Support</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Everything you need to know about using the Attendix Biometric Attendance & AI Analytics System.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-6">
          <div className="flex items-center gap-2 text-2xl font-semibold">
            <BookOpen className="w-6 h-6 text-primary" />
            <h2>How to Use</h2>
          </div>
          
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Fingerprint className="w-5 h-5 text-blue-600" />
                  </div>
                  <CardTitle className="text-lg">For Students</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <ol className="list-decimal list-inside space-y-2">
                  <li>Open the app in a <strong>new tab</strong> (not the preview).</li>
                  <li>Go to <strong>Student Registration</strong> and enroll your fingerprint.</li>
                  <li>When in class, go to <strong>Student Check-In</strong>.</li>
                  <li>Tap the scan button and verify your identity.</li>
                  <li>Wait for the success message to confirm your attendance.</li>
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Users className="w-5 h-5 text-purple-600" />
                  </div>
                  <CardTitle className="text-lg">For Lecturers</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <ol className="list-decimal list-inside space-y-2">
                  <li>Login or Sign Up for a lecturer account.</li>
                  <li>Create your classes in the <strong>Dashboard</strong>.</li>
                  <li>Click <strong>Start Session</strong> when class begins.</li>
                  <li>Monitor check-ins in real-time on the session page.</li>
                  <li>Use <strong>AI Insights</strong> to identify at-risk students.</li>
                </ol>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-2 text-2xl font-semibold">
            <ShieldCheck className="w-6 h-6 text-primary" />
            <h2>Frequently Asked Questions</h2>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left font-medium">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>

      <section className="space-y-6">
        <div className="flex items-center gap-2 text-2xl font-semibold">
          <Mail className="w-6 h-6 text-primary" />
          <h2>Contact Support</h2>
        </div>
        <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  If you encounter any issues or have questions that aren't answered here, please reach out to our dedicated support team.
                </p>
                <div className="flex flex-col gap-3">
                  <a href="mailto:help.fidetv@gmail.com" className="flex items-center gap-3 text-sm font-medium hover:text-primary transition-colors">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Mail className="w-4 h-4 text-primary" />
                    </div>
                    help.fidetv@gmail.com
                  </a>
                  <a href="tel:08108889805" className="flex items-center gap-3 text-sm font-medium hover:text-primary transition-colors">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Phone className="w-4 h-4 text-primary" />
                    </div>
                    08108889805 (Call)
                  </a>
                  <a href="https://wa.me/2348108889805" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm font-medium hover:text-primary transition-colors">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <MessageSquare className="w-4 h-4 text-green-600" />
                    </div>
                    08108889805 (WhatsApp)
                  </a>
                </div>
              </div>
              <div className="bg-primary/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3">
                <div className="p-3 bg-primary/10 rounded-full">
                  <ShieldCheck className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-bold">Technical Support</h3>
                <p className="text-xs text-muted-foreground px-4">
                  Our team is available to assist with biometric registration, account issues, and intelligent analytics queries.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="bg-primary text-primary-foreground">
        <CardContent className="flex flex-col md:flex-row items-center justify-between p-8 gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-2xl font-bold">Ready to get started?</h3>
            <p className="opacity-90">Go back to the home page to begin your attendance journey.</p>
          </div>
          <Button variant="secondary" size="lg" onClick={() => navigate('/')}>
            Back to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
