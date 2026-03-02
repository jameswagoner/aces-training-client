import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ChevronDown, Filter } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { ModuleCard } from '@/components/ModuleCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
    <AppLayout title="Training">
      <div className="py-4 max-w-7xl mx-auto w-full space-y-4 lg:space-y-6">
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 px-4 md:px-6 lg:px-8">
          {/* Search Row - Full width on mobile/tablet, with filters inline on desktop */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative w-full lg:max-w-md"
            >
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search training modules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 w-full"
              />
            </motion.div>

            {/* Desktop Filter Buttons - Inline with search on lg+ */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="hidden lg:flex gap-2 items-center"
            >
              {filters.map((filter) => (
                <Button
                  key={filter}
                  variant={activeFilter === filter ? 'default' : 'secondary'}
                  onClick={() => setActiveFilter(filter)}
                  className={cn(
                    'whitespace-nowrap h-12',
                    activeFilter === filter && 'shadow-glow'
                  )}
                >
                  {filter}
                </Button>
              ))}
            </motion.div>
          </div>

          {/* Mobile Filter Dropdown */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="md:hidden"
          >
            <Select value={activeFilter} onValueChange={setActiveFilter}>
              <SelectTrigger className="w-full h-12 bg-card border-border">
                <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border z-50">
                {filters.map((filter) => (
                  <SelectItem 
                    key={filter} 
                    value={filter}
                    className="cursor-pointer"
                  >
                    {filter}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </motion.div>

          {/* Tablet Filter Buttons - Row below search */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="hidden md:flex lg:hidden gap-2 flex-wrap"
          >
            {filters.map((filter) => (
              <Button
                key={filter}
                variant={activeFilter === filter ? 'default' : 'secondary'}
                onClick={() => setActiveFilter(filter)}
                className={cn(
                  'whitespace-nowrap h-10',
                  activeFilter === filter && 'shadow-glow'
                )}
              >
                {filter}
              </Button>
            ))}
          </motion.div>
        </div>

        {/* Content with padding */}
        <div className="px-4 md:px-6 lg:px-8 space-y-4">
          {/* Results Count */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {filteredModules.length} module{filteredModules.length !== 1 ? 's' : ''} found
            </p>
          </div>

          {/* Module Grid - Responsive */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4 auto-rows-fr">
            {filteredModules.map((module, index) => (
              <motion.div
                key={module.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                className="h-full"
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
        </div>
      </div>
    </AppLayout>
  );
}
