import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  AlertTriangle,
  Phone,
  FileText,
  ChevronRight,
  ClipboardList,
  Heart,
  Shield,
  HardHat,
  Flame,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSafetyReferences, useSafetyDocuments, useEmergencyContacts } from '@/hooks/use-safety';
import { SafetySkeleton } from '@/components/skeletons/SafetySkeleton';
import { ErrorState } from '@/components/ErrorState';
import { IncidentReportForm } from '@/components/IncidentReportForm';
import type { LucideIcon } from 'lucide-react';

function getCategoryIcon(category: string): LucideIcon {
  const lower = category.toLowerCase();
  if (lower.includes('emergency')) return AlertTriangle;
  if (lower.includes('medical') || lower.includes('first aid')) return Heart;
  if (lower.includes('fire')) return Flame;
  if (lower.includes('ppe') || lower.includes('equipment')) return HardHat;
  if (lower.includes('security') || lower.includes('hazard')) return Shield;
  return FileText;
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SafetyPage() {
  const [search, setSearch] = useState('');
  const [showIncidentForm, setShowIncidentForm] = useState(false);

  const referencesQuery = useSafetyReferences();
  const documentsQuery = useSafetyDocuments();
  const contactsQuery = useEmergencyContacts();

  const isLoading = referencesQuery.isPending && documentsQuery.isPending && contactsQuery.isPending;
  const isError = referencesQuery.isError || documentsQuery.isError || contactsQuery.isError;

  if (isLoading) {
    return (
      <AppLayout title="Safety">
        <SafetySkeleton />
      </AppLayout>
    );
  }

  if (isError) {
    return (
      <AppLayout title="Safety">
        <ErrorState
          message="Failed to load safety information"
          onRetry={() => {
            referencesQuery.refetch();
            documentsQuery.refetch();
            contactsQuery.refetch();
          }}
        />
      </AppLayout>
    );
  }

  const references = referencesQuery.data ?? [];
  const documents = documentsQuery.data ?? [];
  const emergencyContacts = contactsQuery.data ?? [];

  const filteredReferences = references.filter((ref) =>
    ref.title.toLowerCase().includes(search.toLowerCase()) ||
    ref.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleEmergencyCall = (phone: string) => {
    window.location.href = `tel:${phone}`;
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
                      key={contact.id}
                      variant="danger"
                      size="sm"
                      className="w-full justify-center"
                      onClick={() => handleEmergencyCall(contact.phone)}
                    >
                      <Phone className="w-4 h-4" />
                      {contact.label} - {contact.category}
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
              {filteredReferences.map((ref, index) => {
                const Icon = getCategoryIcon(ref.category);
                return (
                  <motion.div
                    key={ref.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.05 }}
                  >
                    <Card variant="interactive" className="h-full">
                      <CardContent className="p-4 flex flex-col items-center text-center">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                          <Icon className="w-6 h-6 text-primary" />
                        </div>
                        <h3 className="font-semibold text-foreground text-sm mb-1">
                          {ref.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">{ref.category}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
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
              {documents.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Card variant="interactive">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-info/20 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-6 h-6 text-info" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">{doc.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {doc.fileType.toUpperCase()}
                          {doc.fileSize !== null && ` - ${formatFileSize(doc.fileSize)}`}
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    </CardContent>
                  </Card>
                </a>
              ))}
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
