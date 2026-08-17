import type { TFunction } from 'i18next';
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { CatalogSlice } from '../../app/catalogLoaders';
import { loadGeofencesFromApi } from '../../app/bootstrapApi';
import type { Geofence } from '../../data/domains';
import type { Vehicle } from '../../data/types';
import { api, type ApiDevice, type ApiFleet } from '../../lib/api/client';
import { Icon } from '../../lib/icons';
import {
  catalogKeysForEntities,
  entitiesInSpec,
  joinMultiValues,
  optionsForField,
  parseMultiValues,
  type EntityLists,
} from '../../lib/forms/entities';
import {
  toDateInputValue,
  toDateTimeLocalValue,
} from '../../lib/forms/dates';
import { defaultsFromSpec, validateForm } from '../../lib/forms/helpers';
import type { FormField, FormSpec, FormValue, FormValues } from '../../lib/forms/types';
import { formString } from '../../lib/forms/types';
import { Button } from '../ui/Button';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { MapStopsField } from './MapStopsField';
import { SignaturePadField } from './SignaturePadField';
import styles from './overlays.module.css';

function fieldLabel(t: TFunction, field: FormField, specId?: string): string {
  if (specId) {
    const scoped = `forms.${specId}.fields.${field.key}`;
    const translated = t(scoped, { defaultValue: '' });
    if (translated) return translated;
  }
  return t(`forms.fields.${field.key}`, { defaultValue: field.label });
}

function fieldPlaceholder(
  t: TFunction,
  field: FormField,
  specId?: string,
): string | undefined {
  if (!field.placeholder) return undefined;
  if (specId) {
    const scoped = `forms.${specId}.ph.${field.key}`;
    const translated = t(scoped, { defaultValue: '' });
    if (translated) return translated;
  }
  return t(`forms.ph.${field.key}`, { defaultValue: field.placeholder });
}

function fieldHint(t: TFunction, field: FormField, specId?: string): string | undefined {
  if (!field.hint) return undefined;
  if (specId) {
    const scoped = `forms.${specId}.hint.${field.key}`;
    const translated = t(scoped, { defaultValue: '' });
    if (translated) return translated;
  }
  return t(`forms.hints.${field.key}`, { defaultValue: field.hint });
}

function fieldIsWide(field: FormField, specLen: number): boolean {
  const type = field.type ?? 'text';
  return (
    !!field.wide ||
    type === 'textarea' ||
    type === 'image' ||
    type === 'file' ||
    type === 'signature' ||
    type === 'mapStops' ||
    !!field.multiple ||
    specLen === 1
  );
}

function groupFieldsBySection(fields: FormField[]): { title?: string; fields: FormField[] }[] {
  const groups: { title?: string; fields: FormField[] }[] = [];
  for (const field of fields) {
    const title = field.section?.trim() || undefined;
    const last = groups[groups.length - 1];
    if (last && last.title === title) last.fields.push(field);
    else groups.push({ title, fields: [field] });
  }
  return groups;
}

export interface FormModalProps {
  open: boolean;
  spec: FormSpec | null;
  vehicles: Vehicle[];
  catalog: CatalogSlice;
  refreshCatalog: (keys?: (keyof CatalogSlice)[]) => Promise<void>;
  submitting?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (values: FormValues) => void;
}

function FileFieldControl({
  field,
  id,
  value,
  disabled,
  onChange,
}: {
  field: FormField;
  id: string;
  value: FormValue;
  disabled?: boolean;
  onChange: (v: FormValue) => void;
}) {
  const { t } = useTranslation();
  const file = value instanceof File ? value : null;
  const isImage = field.type === 'image';
  const previewUrl = useMemo(
    () => (isImage && file ? URL.createObjectURL(file) : null),
    [isImage, file],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className={styles.formFileRow}>
      {previewUrl ? (
        <img src={previewUrl} alt="" className={styles.formImagePreview} />
      ) : null}
      <div className={styles.formFileMeta}>
        <input
          id={id}
          className={styles.formControl}
          type="file"
          accept={field.accept || (isImage ? 'image/jpeg,image/png,image/webp' : undefined)}
          disabled={disabled}
          onChange={(e) => {
            const next = e.target.files?.[0] ?? null;
            onChange(next);
          }}
        />
        {file ? (
          <span className={styles.formHint}>
            {file.name} · {(file.size / 1024).toFixed(1)} KB
            <button
              type="button"
              className={styles.formClearFile}
              disabled={disabled}
              onClick={() => onChange(null)}
            >
              {t('form.clearFile', { defaultValue: 'Clear' })}
            </button>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function FieldControl({
  field,
  id,
  value,
  options,
  disabled,
  autoFocus,
  specId,
  onChange,
}: {
  field: FormField;
  id: string;
  value: FormValue;
  options: { value: string; label: string }[];
  disabled?: boolean;
  autoFocus?: boolean;
  specId?: string;
  onChange: (v: FormValue) => void;
}) {
  const { t } = useTranslation();
  const type = field.type ?? 'text';
  const label = fieldLabel(t, field, specId);
  const placeholder = fieldPlaceholder(t, field, specId);

  if (type === 'image' || type === 'file') {
    return (
      <FileFieldControl
        field={field}
        id={id}
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  if (type === 'mapStops') {
    return (
      <MapStopsField
        value={typeof value === 'string' ? value : '{}'}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  if (type === 'signature') {
    return (
      <SignaturePadField
        value={value instanceof File ? value : null}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  const str = typeof value === 'string' ? value : '';

  if (type === 'checkbox') {
    const checked = str === 'true' || str === '1' || str === 'yes';
    return (
      <div className={styles.formToggleRow}>
        <ToggleSwitch
          checked={checked}
          disabled={disabled}
          onChange={(next) => onChange(next ? 'true' : 'false')}
          aria-labelledby={id}
        />
      </div>
    );
  }

  if ((type === 'select' || type === 'entity') && field.multiple) {
    const selected = new Set(parseMultiValues(str));
    return (
      <div
        id={id}
        className={styles.formMultiList}
        role="group"
        aria-label={label}
      >
        {options.map((opt) => {
          const checked = selected.has(opt.value);
          return (
            <label key={opt.value} className={styles.formMultiOption}>
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => {
                  const next = new Set(selected);
                  if (checked) next.delete(opt.value);
                  else next.add(opt.value);
                  onChange(joinMultiValues([...next]));
                }}
              />
              <span>
                {t(`forms.opts.${opt.value}`, { defaultValue: opt.label })}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  if (type === 'select' || type === 'entity') {
    const emptyLabel =
      field.required === false
        ? t('form.none', { defaultValue: '— None —' })
        : t('form.selectField', {
            defaultValue: 'Select {{field}}…',
            field: label.toLowerCase(),
          });
    return (
      <select
        id={id}
        className={styles.formControl}
        value={str}
        disabled={disabled || (type === 'entity' && options.length === 0)}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{emptyLabel}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {t(`forms.opts.${opt.value}`, { defaultValue: opt.label })}
          </option>
        ))}
      </select>
    );
  }

  if (type === 'textarea') {
    return (
      <textarea
        id={id}
        className={styles.formTextarea}
        value={str}
        placeholder={placeholder}
        disabled={disabled}
        rows={3}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  if (type === 'color') {
    const hex = str || '#3d7ea6';
    return (
      <div className={styles.formColorRow}>
        <input
          id={id}
          className={styles.formColorSwatch}
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#3d7ea6'}
          disabled={disabled}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t('form.colorPickerAria', {
            defaultValue: '{{field}} picker',
            field: label,
          })}
        />
        <input
          className={styles.formControl}
          type="text"
          value={hex}
          disabled={disabled}
          placeholder="#000000"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  const inputType =
    type === 'number'
      ? 'number'
      : type === 'email'
        ? 'email'
        : type === 'password'
          ? 'password'
          : type === 'date'
            ? 'date'
            : type === 'datetime'
              ? 'datetime-local'
              : 'text';

  const inputValue =
    type === 'date'
      ? toDateInputValue(str)
      : type === 'datetime'
        ? toDateTimeLocalValue(str)
        : str;

  return (
    <input
      id={id}
      className={styles.formControl}
      type={inputType}
      value={inputValue}
      placeholder={placeholder}
      disabled={disabled}
      autoComplete="off"
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function FormModal({
  open,
  spec,
  vehicles,
  catalog,
  refreshCatalog,
  submitting,
  error,
  onClose,
  onSubmit,
}: FormModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [values, setValues] = useState<FormValues>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const [fleets, setFleets] = useState<ApiFleet[]>([]);
  const [devices, setDevices] = useState<ApiDevice[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [loadingEntities, setLoadingEntities] = useState(false);
  /** Section titles currently expanded (collapsedSections start closed). */
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open && spec) {
      setValues(defaultsFromSpec(spec));
      setLocalError(null);
      const collapsed = new Set(spec.collapsedSections ?? []);
      const next: Record<string, boolean> = {};
      for (const title of collapsed) next[title] = false;
      setExpandedSections(next);
    }
  }, [open, spec]);

  useEffect(() => {
    if (!open || !spec) return;
    const entities = entitiesInSpec(spec);
    if (!entities.length) {
      setLoadingEntities(false);
      return;
    }

    let cancelled = false;
    setLoadingEntities(true);

    void (async () => {
      try {
        const keys = catalogKeysForEntities(entities);
        if (keys.length) await refreshCatalog(keys);
        if (entities.includes('fleet')) {
          const res = await api.listFleets();
          if (!cancelled) setFleets(res.items || []);
        }
        if (entities.includes('deviceId')) {
          const res = await api.listDevices();
          if (!cancelled) setDevices(res.items || []);
        }
        if (entities.includes('geofenceId')) {
          const list = await loadGeofencesFromApi();
          if (!cancelled) setGeofences(list);
        }
      } catch {
        /* empty options handled in UI */
      } finally {
        setLoadingEntities(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, spec, refreshCatalog]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  const lists: EntityLists = useMemo(
    () => ({
      fleets,
      vehicles,
      drivers: catalog.drivers,
      sites: catalog.sites,
      users: catalog.users,
      deviceModels: catalog.deviceModels,
      firmware: catalog.firmware,
      assets: catalog.assets,
      classes: catalog.classes,
      groups: catalog.groups,
      devices,
      warranties: catalog.warranties,
      branches: catalog.branches,
      maintenanceVendors: catalog.maintenanceVendors,
      jobTemplates: catalog.jobTemplates,
      rentalCustomers: catalog.rentalCustomers,
      rentalRatePlans: catalog.rentalRatePlans,
      rentalAgreements: catalog.rentalAgreements,
      schoolStudents: catalog.schoolStudents,
      schoolGuardians: catalog.schoolGuardians,
      schoolRoutes: catalog.schoolRoutes,
      roles: catalog.roles,
      geofences,
    }),
    [
      fleets,
      vehicles,
      catalog.drivers,
      catalog.sites,
      catalog.users,
      catalog.deviceModels,
      catalog.firmware,
      catalog.assets,
      catalog.classes,
      catalog.groups,
      catalog.warranties,
      catalog.branches,
      catalog.maintenanceVendors,
      catalog.jobTemplates,
      catalog.rentalCustomers,
      catalog.rentalRatePlans,
      catalog.rentalAgreements,
      catalog.schoolStudents,
      catalog.schoolGuardians,
      catalog.schoolRoutes,
      catalog.roles,
      devices,
      geofences,
    ],
  );

  if (!open || !spec) return null;

  const setField = (key: string, value: FormValue) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'entityType' && formString(prev, 'entityType') !== formString(next, 'entityType')) {
        next.entity = '';
      }
      return next;
    });
    if (localError) setLocalError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateForm(spec, values);
    if (err) {
      setLocalError(err);
      return;
    }
    for (const field of spec.fields) {
      if (field.type !== 'entity' || field.required === false) continue;
      const opts = optionsForField(field, lists, values);
      if (!opts.length) {
        setLocalError(
          t('form.noEntitiesAvailable', {
            defaultValue: 'No {{field}} available yet. Load or create some first.',
            field: fieldLabel(t, field).toLowerCase(),
          }),
        );
        return;
      }
      if (field.multiple && !parseMultiValues(formString(values, field.key)).length) {
        setLocalError(
          t('form.required', {
            defaultValue: '{{field}} is required.',
            field: fieldLabel(t, field),
          }),
        );
        return;
      }
    }
    onSubmit(values);
  };

  const displayError = localError || error;
  const hasMapStops = spec.fields.some((f) => f.type === 'mapStops');

  return (
    <div
      className={styles.formBackdrop}
      onClick={() => {
        if (!submitting) onClose();
      }}
      role="presentation"
    >
      <div
        className={hasMapStops ? styles.formModalWide : styles.formModal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
      >
        <header className={styles.formHeader}>
          <div className={styles.formHeaderText}>
            <h2 id={titleId} className={styles.formTitle}>
              {t(`forms.${spec.id}.title`, { defaultValue: spec.title })}
            </h2>
            {spec.description ? (
              <p className={styles.formDescription}>
                {t(`forms.${spec.id}.description`, { defaultValue: spec.description })}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={submitting}
            aria-label={t('common.close', { defaultValue: 'Close' })}
          >
            <Icon name="x" size={16} />
          </button>
        </header>

        <form className={styles.formBody} onSubmit={handleSubmit}>
          {loadingEntities ? (
            <p className={styles.formLoading}>
              {t('form.loadingOptions', { defaultValue: 'Loading options…' })}
            </p>
          ) : null}
          {groupFieldsBySection(spec.fields).map((group, groupIndex) => {
            const sectionTitle = group.title;
            const startsCollapsed =
              !!sectionTitle && (spec.collapsedSections ?? []).includes(sectionTitle);
            const showFields =
              !startsCollapsed ||
              (sectionTitle != null && expandedSections[sectionTitle] === true);
            const sectionLabel = sectionTitle
              ? t(`forms.sections.${sectionTitle}`, { defaultValue: sectionTitle })
              : null;

            return (
              <div
                key={sectionTitle ?? `__ungrouped-${groupIndex}`}
                className={styles.formSection}
              >
                {sectionTitle && startsCollapsed ? (
                  <button
                    type="button"
                    className={styles.formSectionToggle}
                    aria-expanded={showFields}
                    onClick={() =>
                      setExpandedSections((prev) => ({
                        ...prev,
                        [sectionTitle]: !showFields,
                      }))
                    }
                  >
                    <Icon
                      name={showFields ? 'chevron-down' : 'chevron-right'}
                      size={14}
                      aria-hidden
                    />
                    <span>{sectionLabel}</span>
                  </button>
                ) : sectionTitle ? (
                  <h3 className={styles.formSectionTitle}>{sectionLabel}</h3>
                ) : null}
                {showFields ? (
                  <div className={styles.formGrid}>
                    {group.fields.map((field) => {
                      const id = `${spec.id}-${field.key}`;
                      const value =
                        values[field.key] ??
                        (field.type === 'image' || field.type === 'file' ? null : '');
                      const type = field.type ?? 'text';
                      const wide = fieldIsWide(field, spec.fields.length);
                      const options = optionsForField(field, lists, values);
                      const useDiv =
                        type === 'mapStops' ||
                        type === 'checkbox' ||
                        field.multiple;
                      const FieldWrap = useDiv ? 'div' : 'label';
                      const globalIndex = spec.fields.findIndex((f) => f.key === field.key);
                      return (
                        <FieldWrap
                          key={field.key}
                          className={wide ? styles.formFieldWide : styles.formField}
                          {...(useDiv ? {} : { htmlFor: id })}
                        >
                          <span
                            className={styles.formLabel}
                            id={type === 'checkbox' ? id : undefined}
                          >
                            {fieldLabel(t, field, spec.id)}
                            {(() => {
                              const when = field.requiredWhen;
                              let optional: boolean;
                              if (when != null) {
                                const skipped =
                                  !!when.unlessField &&
                                  !!formString(values, when.unlessField).trim();
                                const whenActive =
                                  formString(values, when.field).trim() === when.equals;
                                optional = skipped || !whenActive;
                              } else {
                                optional = field.required === false || type === 'checkbox';
                              }
                              return optional ? (
                                <span className={styles.formOptional}>
                                  {t('form.optional', { defaultValue: 'Optional' })}
                                </span>
                              ) : null;
                            })()}
                          </span>
                          <FieldControl
                            field={field}
                            id={id}
                            value={value}
                            options={options}
                            disabled={submitting || loadingEntities}
                            autoFocus={
                              globalIndex === 0 && type !== 'mapStops' && type !== 'checkbox'
                            }
                            specId={spec.id}
                            onChange={(v) => setField(field.key, v)}
                          />
                          {field.type === 'entity' &&
                          !loadingEntities &&
                          options.length === 0 ? (
                            <span className={styles.formHint}>
                              {t('form.noRecords', {
                                defaultValue: 'No {{field}} records found.',
                                field: fieldLabel(t, field, spec.id).toLowerCase(),
                              })}
                            </span>
                          ) : field.hint ? (
                            <span className={styles.formHint}>
                              {fieldHint(t, field, spec.id)}
                            </span>
                          ) : null}
                        </FieldWrap>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}

          {displayError ? (
            <div className={styles.formError} role="alert">
              {displayError}
            </div>
          ) : null}

          <footer className={styles.formFooter}>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              {t('common.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || loadingEntities}
            >
              {submitting
                ? t('form.saving', { defaultValue: 'Saving…' })
                : t(`forms.${spec.id}.submit`, {
                    defaultValue: spec.submitLabel || t('common.save', { defaultValue: 'Save' }),
                  })}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
