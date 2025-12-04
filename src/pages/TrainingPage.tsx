import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNavigation } from '@/components/BottomNavigation';
import { ModuleCard } from '@/components/ModuleCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { mockModules } from '@/data/mockData';
import { cn } from '@/lib/utils';

const filters = ['All', 'In Progress', 'Not Started', 'Complete', 'Overdue'];

export default function TrainingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredModules = mockModules.filter((module) => {
    const matchesSearch = module.title.toLowerCase().includes(search.toLowerCase()) ||
      module.category.toLowerCase().includes(search.toLowerCase());
    
    if (activeFilter === 'All') return matchesSearch;
    if (activeFilter === 'In Progress') return matchesSearch && module.status === 'in_progress';
    if (activeFilter === 'Not Started') return matchesSearch && module.status === 'pending';
    if (activeFilter === 'Complete') return matchesSearch && module.status === 'complete';
    if (activeFilter === 'Overdue') return matchesSearch && module.status === 'overdue';
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Training" />

      <main className="px-4 py-4 max-w-lg mx-auto space-y-4">
        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search training modules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex gap-2 overflow-x-auto hide-scrollbar pb-2"
        >
          {filters.map((filter) => (
            <Button
              key={filter}
              variant={activeFilter === filter ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setActiveFilter(filter)}
              className={cn(
                'flex-shrink-0',
                activeFilter === filter && 'shadow-glow'
              )}
            >
              {filter}
            </Button>
          ))}
        </motion.div>

        {/* Results Count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {filteredModules.length} module{filteredModules.length !== 1 ? 's' : ''} found
          </p>
        </div>

        {/* Module List */}
        <div className="space-y-3">
          {filteredModules.map((module, index) => (
            <motion.div
              key={module.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <ModuleCard
                module={module}
                onClick={() => navigate(`/module/${module.id}`)}
              />
            </motion.div>
          ))}
        </div>

        {filteredModules.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <p className="text-muted-foreground">No modules found matching your criteria.</p>
          </motion.div>
        )}
      </main>

      <BottomNavigation />
    </div>
  );
}
