import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, AlertTriangle, Phone, FileText, ChevronRight } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNavigation } from '@/components/BottomNavigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { safetyReferences } from '@/data/mockData';
import { toast } from 'sonner';

const emergencyContacts = [
  { name: 'Site Emergency', number: '911', icon: Phone },
  { name: 'Safety Manager', number: '(555) 123-4567', icon: Phone },
];

export default function SafetyPage() {
  const [search, setSearch] = useState('');

  const filteredReferences = safetyReferences.filter((ref) =>
    ref.title.toLowerCase().includes(search.toLowerCase()) ||
    ref.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleEmergencyCall = (number: string) => {
    toast.info(`Calling ${number}...`);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Safety" />

      <main className="px-4 py-4 max-w-lg mx-auto space-y-6">
        {/* Emergency Alert Banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="status" className="border-l-danger bg-danger/10">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-danger/20 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-danger" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">Emergency?</h3>
                  <p className="text-sm text-muted-foreground">
                    Tap below to call for immediate help
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {emergencyContacts.map((contact) => (
                  <Button
                    key={contact.number}
                    variant="danger"
                    size="sm"
                    onClick={() => handleEmergencyCall(contact.number)}
                    className="w-full"
                  >
                    <Phone className="w-4 h-4" />
                    {contact.name}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search safety procedures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </motion.div>

        {/* Quick Access Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          <h2 className="text-lg font-semibold text-foreground">Quick Reference</h2>
          
          <div className="grid grid-cols-2 gap-3">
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
        </motion.section>
      </main>

      <BottomNavigation />
    </div>
  );
}
