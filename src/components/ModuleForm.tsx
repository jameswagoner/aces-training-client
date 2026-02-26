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
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FormField, FormDefinition } from '@/types/training';
import { useSubmitForm } from '@/hooks/use-submit-form';
import { parseValidationErrors } from '@/lib/validation-errors';
import { toast } from 'sonner';

interface ModuleFormProps {
  formDefinition: FormDefinition;
  moduleId: string;
  onComplete: () => void;
}

// Group flat fields into sections
function groupFieldsIntoSections(fields: FormField[]) {
  const sorted = [...fields].sort((a, b) => a.position - b.position);
  const sections: { key: string; label: string; description: string | null; fields: FormField[] }[] = [];

  for (const field of sorted) {
    if (field.type === 'section') {
      sections.push({ key: field.field_key, label: field.label, description: field.description, fields: [] });
    } else {
      if (sections.length === 0) {
        sections.push({ key: '_default', label: '', description: null, fields: [] });
      }
      sections[sections.length - 1].fields.push(field);
    }
  }

  return sections;
}

export function ModuleForm({ formDefinition, moduleId, onComplete }: ModuleFormProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [photos, setPhotos] = useState<Record<string, File[]>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const submitForm = useSubmitForm(moduleId);
  const sections = groupFieldsIntoSections(formDefinition.fields);

  const updateField = (fieldKey: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
  };

  const toggleCheckboxOption = (fieldKey: string, option: string) => {
    setFormData((prev) => {
      const current: string[] = prev[fieldKey] || [];
      return {
        ...prev,
        [fieldKey]: current.includes(option)
          ? current.filter((o: string) => o !== option)
          : [...current, option],
      };
    });
  };

  const handlePhotoUpload = (fieldKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
    setPhotos((prev) => ({
      ...prev,
      [fieldKey]: [...(prev[fieldKey] || []), ...imageFiles],
    }));
  };

  const removePhoto = (fieldKey: string, index: number) => {
    setPhotos((prev) => ({
      ...prev,
      [fieldKey]: (prev[fieldKey] || []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    const missingFields: string[] = [];
    for (const field of formDefinition.fields) {
      if (field.required && field.type !== 'section' && field.type !== 'image' && field.type !== 'checkbox') {
        const val = formData[field.field_key];
        if (val === undefined || val === null || val === '') {
          missingFields.push(field.label);
        }
      }
    }

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.slice(0, 3).join(', ')}${missingFields.length > 3 ? '...' : ''}`);
      return;
    }

    setFieldErrors({});

    // Collect all photos into a flat array
    const allPhotos: File[] = Object.values(photos).flat();

    try {
      await submitForm.mutateAsync({ responses: formData, photos: allPhotos });
      setIsSubmitted(true);
      onComplete();
    } catch (error) {
      const errors = parseValidationErrors(error);
      if (errors) {
        setFieldErrors(errors);
      } else {
        toast.error('Failed to submit form. Please try again.');
      }
    }
  };

  if (isSubmitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Card variant="glass">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Form Submitted!</h3>
            <p className="text-muted-foreground">
              Your response for "{formDefinition.formTitle}" has been recorded successfully.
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
          key={section.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: sIndex * 0.1 }}
        >
          <Card variant="glass">
            <CardContent className="p-4 md:p-6 space-y-5">
              {section.label && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{section.label}</h3>
                  {section.description && (
                    <p className="text-sm text-muted-foreground mt-1">{section.description}</p>
                  )}
                </div>
              )}

              <div className="space-y-6 divide-y divide-border/50 [&>*:not(:first-child)]:pt-6">
                {section.fields.map((field) => (
                  <FormFieldRenderer
                    key={field.field_key}
                    field={field}
                    value={formData[field.field_key]}
                    photos={photos[field.field_key] || []}
                    fieldErrors={fieldErrors}
                    onValueChange={(val) => updateField(field.field_key, val)}
                    onCheckboxToggle={(opt) => toggleCheckboxOption(field.field_key, opt)}
                    onPhotoUpload={(e) => handlePhotoUpload(field.field_key, e)}
                    onRemovePhoto={(i) => removePhoto(field.field_key, i)}
                    fileInputRef={(el) => { fileInputRefs.current[field.field_key] = el; }}
                    onTriggerUpload={() => fileInputRefs.current[field.field_key]?.click()}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: sections.length * 0.1 }}
      >
        <Button variant="hero" size="lg" className="w-full" onClick={handleSubmit} disabled={submitForm.isPending}>
          {submitForm.isPending ? (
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

// ---------- Field Renderer ----------

interface FormFieldRendererProps {
  field: FormField;
  value: any;
  photos: File[];
  fieldErrors: Record<string, string>;
  onValueChange: (val: any) => void;
  onCheckboxToggle: (opt: string) => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: (index: number) => void;
  fileInputRef: (el: HTMLInputElement | null) => void;
  onTriggerUpload: () => void;
}

function FormFieldRenderer({
  field,
  value,
  photos,
  fieldErrors,
  onValueChange,
  onCheckboxToggle,
  onPhotoUpload,
  onRemovePhoto,
  fileInputRef,
  onTriggerUpload,
}: FormFieldRendererProps) {
  const showLabel = field.type !== 'toggle';

  return (
    <div className="space-y-2">
      {showLabel && (
        <Label htmlFor={field.field_key}>
          {field.label}
          {field.required && <span className="text-destructive ml-1">*</span>}
        </Label>
      )}
      {field.description && field.type !== 'toggle' && (
        <p className="text-xs text-muted-foreground -mt-1">{field.description}</p>
      )}

      {field.type === 'text' && (
        <Input
          id={field.field_key}
          placeholder={field.placeholder || ''}
          value={value || ''}
          onChange={(e) => onValueChange(e.target.value)}
        />
      )}

      {field.type === 'number' && (
        <Input
          id={field.field_key}
          type="number"
          placeholder={field.placeholder || ''}
          value={value || ''}
          onChange={(e) => onValueChange(e.target.value)}
        />
      )}

      {field.type === 'date' && (
        <Input
          id={field.field_key}
          type="date"
          value={value || ''}
          onChange={(e) => onValueChange(e.target.value)}
        />
      )}

      {field.type === 'textarea' && (
        <Textarea
          id={field.field_key}
          placeholder={field.placeholder || ''}
          value={value || ''}
          onChange={(e) => onValueChange(e.target.value)}
          rows={3}
        />
      )}

      {field.type === 'select' && field.options && (
        <Select value={value || ''} onValueChange={onValueChange}>
          <SelectTrigger id={field.field_key}>
            <SelectValue placeholder={field.placeholder || 'Select an option'} />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {field.type === 'toggle' && (
        <div className="flex items-center justify-between gap-4 py-1">
          <div className="space-y-0.5">
            <Label htmlFor={field.field_key} className="cursor-pointer">
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {field.description && (
              <p className="text-xs text-muted-foreground">{field.description}</p>
            )}
          </div>
          <Switch
            id={field.field_key}
            checked={!!value}
            onCheckedChange={onValueChange}
          />
        </div>
      )}

      {field.type === 'radio' && field.options && (
        <RadioGroup value={value || ''} onValueChange={onValueChange} className="mt-2">
          {field.options.map((opt) => (
            <div key={opt} className="flex items-center gap-3">
              <RadioGroupItem value={opt} id={`${field.field_key}_${opt}`} />
              <Label htmlFor={`${field.field_key}_${opt}`} className="cursor-pointer font-normal">
                {opt}
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}

      {field.type === 'checkbox' && field.options && (
        <div className="space-y-2">
          {field.options.map((opt) => (
            <div key={opt} className="flex items-center gap-3">
              <Checkbox
                id={`${field.field_key}_${opt}`}
                checked={(value || []).includes(opt)}
                onCheckedChange={() => onCheckboxToggle(opt)}
              />
              <Label htmlFor={`${field.field_key}_${opt}`} className="cursor-pointer font-normal">
                {opt}
              </Label>
            </div>
          ))}
        </div>
      )}

      {field.type === 'image' && (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onPhotoUpload}
          />

          <AnimatePresence>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative aspect-square rounded-lg overflow-hidden"
                  >
                    <img src={URL.createObjectURL(photo)} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(i)}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-destructive/80 flex items-center justify-center"
                    >
                      <X className="w-3 h-3 text-destructive-foreground" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>

          <Button type="button" variant="outline" size="sm" onClick={onTriggerUpload} className="gap-2">
            <Camera className="w-4 h-4" />
            Add Photos
          </Button>
        </div>
      )}

      {fieldErrors[field.field_key] && (
        <p className="text-sm text-destructive">{fieldErrors[field.field_key]}</p>
      )}
    </div>
  );
}
