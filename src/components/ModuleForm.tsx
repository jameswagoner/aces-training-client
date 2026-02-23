import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, CheckCircle2, Upload, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormSection } from '@/types/training';
import { toast } from 'sonner';

interface ModuleFormProps {
  sections: FormSection[];
  moduleTitle: string;
  onComplete: () => void;
}

export function ModuleForm({ sections, moduleTitle, onComplete }: ModuleFormProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const updateField = (fieldId: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handlePhotoUpload = (fieldId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPhotos((prev) => ({
          ...prev,
          [fieldId]: [...(prev[fieldId] || []), ev.target?.result as string],
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (fieldId: string, index: number) => {
    setPhotos((prev) => ({
      ...prev,
      [fieldId]: (prev[fieldId] || []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = () => {
    // Check required fields
    const missingFields: string[] = [];
    sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.required && !formData[field.id] && field.type !== 'image_upload' && field.type !== 'checkbox') {
          missingFields.push(field.label);
        }
      });
    });

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.slice(0, 3).join(', ')}${missingFields.length > 3 ? '...' : ''}`);
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      onComplete();
    }, 1500);
  };

  if (isSubmitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Card variant="glass">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Form Submitted!</h3>
            <p className="text-muted-foreground">
              Your response for "{moduleTitle}" has been recorded successfully.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {sections.map((section, sIndex) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: sIndex * 0.1 }}
        >
          <Card variant="glass">
            <CardContent className="p-4 md:p-6 space-y-5">
              {/* Section Header */}
              <div>
                <h3 className="text-lg font-semibold text-foreground">{section.title}</h3>
                {section.description && (
                  <p className="text-sm text-muted-foreground mt-1">{section.description}</p>
                )}
              </div>

              {/* Fields */}
              <div className="space-y-4">
                {section.fields.map((field) => (
                  <div key={field.id} className="space-y-2">
                    {field.type !== 'checkbox' && (
                      <Label htmlFor={field.id}>
                        {field.label}
                        {field.required && <span className="text-destructive ml-1">*</span>}
                      </Label>
                    )}

                    {field.type === 'text' && (
                      <Input
                        id={field.id}
                        placeholder={field.placeholder}
                        value={formData[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                      />
                    )}

                    {field.type === 'number' && (
                      <Input
                        id={field.id}
                        type="number"
                        placeholder={field.placeholder}
                        value={formData[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                      />
                    )}

                    {field.type === 'date' && (
                      <Input
                        id={field.id}
                        type="date"
                        value={formData[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                      />
                    )}

                    {field.type === 'textarea' && (
                      <Textarea
                        id={field.id}
                        placeholder={field.placeholder}
                        value={formData[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                        rows={3}
                      />
                    )}

                    {field.type === 'select' && field.options && (
                      <Select
                        value={formData[field.id] || ''}
                        onValueChange={(val) => updateField(field.id, val)}
                      >
                        <SelectTrigger id={field.id}>
                          <SelectValue placeholder="Select an option" />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {field.type === 'checkbox' && (
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={field.id}
                          checked={!!formData[field.id]}
                          onCheckedChange={(checked) => updateField(field.id, checked)}
                        />
                        <Label htmlFor={field.id} className="cursor-pointer">
                          {field.label}
                        </Label>
                      </div>
                    )}

                    {field.type === 'image_upload' && (
                      <div className="space-y-3">
                        <input
                          ref={(el) => { fileInputRefs.current[field.id] = el; }}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(field.id, e)}
                        />

                        {/* Photo Previews */}
                        <AnimatePresence>
                          {(photos[field.id] || []).length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                              {photos[field.id].map((photo, i) => (
                                <motion.div
                                  key={i}
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.8 }}
                                  className="relative aspect-square rounded-lg overflow-hidden"
                                >
                                  <img src={photo} alt="" className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => removePhoto(field.id, i)}
                                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-destructive/80 flex items-center justify-center"
                                  >
                                    <X className="w-3 h-3 text-destructive-foreground" />
                                  </button>
                                </motion.div>
                              ))}
                            </div>
                          )}
                        </AnimatePresence>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRefs.current[field.id]?.click()}
                          className="gap-2"
                        >
                          <Camera className="w-4 h-4" />
                          Add Photos
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}

      {/* Submit */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: sections.length * 0.1 }}
      >
        <Button
          variant="hero"
          size="lg"
          className="w-full"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Submit Form
            </>
          )}
        </Button>
      </motion.div>
    </div>
  );
}
