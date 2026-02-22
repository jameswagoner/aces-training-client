import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, AlertTriangle, Phone, FileText, ChevronRight, ClipboardList } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { safetyReferences } from '@/data/mockData';
import { toast } from 'sonner';
import { IncidentReportForm } from '@/components/IncidentReportForm';

const emergencyContacts = [
  { name: 'Site Emergency', number: '911', icon: Phone },
  { name: 'Safety Manager', number: '(555) 123-4567', icon: Phone },
];

export default function SafetyPage() {
  const [search, setSearch] = useState('');
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const filteredReferences = safetyReferences.filter((ref) =>
    ref.title.toLowerCase().includes(search.toLowerCase()) ||
    ref.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleEmergencyCall = (number: string) => {
    toast.info(`Calling ${number}...`);
  };

  return (
    <AppLayout title="Safety">
      <div className="px-4 py-4 md:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Emergency & Incident Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Emergency Card */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card variant="status" className="border-l-danger bg-danger/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-danger/20 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 text-danger" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm">Emergency?</h3>
                    <p className="text-xs text-muted-foreground">Call for immediate help</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {emergencyContacts.map((contact) => (
                    <Button
                      key={contact.number}
                      variant="danger"
                      size="sm"
                      className="w-full justify-center"
                      onClick={() => handleEmergencyCall(contact.number)}
                    >
                      <Phone className="w-4 h-4" />
                      {contact.name}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Incident Report Card */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card variant="status" className="border-l-warning bg-warning/5 h-full">
              <CardContent className="p-4 flex flex-col h-full">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-4 h-4 text-warning" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm">Report an Incident</h3>
                    <p className="text-xs text-muted-foreground">Document concerns or near-misses</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => setShowIncidentForm(true)}
                  className="w-full justify-center gap-1.5 mt-auto"
                >
                  <ClipboardList className="w-4 h-4" />
                  Report Incident
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative max-w-md"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search safety procedures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </motion.div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Quick Reference Section */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 space-y-3"
          >
            <h2 className="text-lg font-semibold text-foreground">Quick Reference</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
              {filteredReferences.map((ref, index) => (
                <motion.div
                  key={ref.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + index * 0.05 }}
                >
                  <Card variant="interactive" className="h-full">
                    <CardContent className="p-4 flex flex-col items-center text-center">
                      <span className="text-4xl mb-2">{ref.icon}</span>
                      <h3 className="font-semibold text-foreground text-sm mb-1">
                        {ref.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">{ref.category}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Documents Section */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-3"
          >
            <h2 className="text-lg font-semibold text-foreground">Safety Documents</h2>
            
            <div className="space-y-3">
              <Card variant="interactive">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-info/20 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-info" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">Site Safety Manual</h3>
                    <p className="text-sm text-muted-foreground">Complete safety guidelines</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </CardContent>
              </Card>

              <Card variant="interactive">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-warning/20 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-6 h-6 text-warning" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">Hazard Reports</h3>
                    <p className="text-sm text-muted-foreground">Report and view hazards</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </CardContent>
              </Card>
            </div>
          </motion.section>
        </div>

        {/* Incident Report Form */}
        <IncidentReportForm
          open={showIncidentForm}
          onOpenChange={setShowIncidentForm}
        />
      </div>
    </AppLayout>
  );
}
