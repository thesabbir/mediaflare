import { FieldDefinition, ValidationRule } from './schema';

export interface ValidationError {
  field: string;
  message: string;
  rule: string;
  value?: any;
}

export class ValidationErrors extends Error {
  public errors: ValidationError[];
  
  constructor(errors: ValidationError[]) {
    super(`Validation failed: ${errors.map(e => `${e.field}: ${e.message}`).join(', ')}`);
    this.errors = errors;
    this.name = 'ValidationErrors';
  }
}

export class Validator {
  static validate(data: Record<string, any>, schema: Record<string, FieldDefinition>): ValidationError[] {
    const errors: ValidationError[] = [];
    
    for (const [fieldName, fieldDef] of Object.entries(schema)) {
      const value = data[fieldName];
      const fieldErrors = this.validateField(fieldName, value, fieldDef);
      errors.push(...fieldErrors);
    }
    
    return errors;
  }
  
  static validateField(fieldName: string, value: any, fieldDef: FieldDefinition): ValidationError[] {
    const errors: ValidationError[] = [];
    
    for (const rule of fieldDef.validation) {
      const error = this.validateRule(fieldName, value, rule, fieldDef);
      if (error) {
        errors.push(error);
      }
    }
    
    return errors;
  }
  
  private static validateRule(
    fieldName: string, 
    value: any, 
    rule: ValidationRule, 
    fieldDef: FieldDefinition
  ): ValidationError | null {
    switch (rule.type) {
      case 'required':
        if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) {
          return {
            field: fieldName,
            message: rule.message || `${fieldName} is required`,
            rule: 'required',
            value
          };
        }
        break;
        
      case 'min':
        if (typeof value === 'string' || Array.isArray(value)) {
          if (value.length < rule.value) {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be at least ${rule.value} characters`,
              rule: 'min',
              value
            };
          }
        } else if (typeof value === 'number') {
          if (value < rule.value) {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be at least ${rule.value}`,
              rule: 'min',
              value
            };
          }
        }
        break;
        
      case 'max':
        if (typeof value === 'string' || Array.isArray(value)) {
          if (value.length > rule.value) {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be at most ${rule.value} characters`,
              rule: 'max',
              value
            };
          }
        } else if (typeof value === 'number') {
          if (value > rule.value) {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be at most ${rule.value}`,
              rule: 'max',
              value
            };
          }
        }
        break;
        
      case 'pattern':
        if (typeof value === 'string' && !rule.value.test(value)) {
          return {
            field: fieldName,
            message: rule.message || `${fieldName} format is invalid`,
            rule: 'pattern',
            value
          };
        }
        break;
        
      case 'email':
        if (typeof value === 'string') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be a valid email address`,
              rule: 'email',
              value
            };
          }
        }
        break;
        
      case 'url':
        if (typeof value === 'string') {
          try {
            new URL(value);
          } catch {
            return {
              field: fieldName,
              message: rule.message || `${fieldName} must be a valid URL`,
              rule: 'url',
              value
            };
          }
        }
        break;
    }
    
    return null;
  }
  
  static sanitize(data: Record<string, any>, schema: Record<string, FieldDefinition>): Record<string, any> {
    const sanitized: Record<string, any> = {};
    
    for (const [fieldName, fieldDef] of Object.entries(schema)) {
      let value = data[fieldName];
      
      // Apply transforms
      if (fieldDef.transform && value != null) {
        value = fieldDef.transform(value);
      }
      
      // Type coercion based on field type
      value = this.coerceType(value, fieldDef);
      
      // Apply default values
      if (value == null && fieldDef.defaultValue != null) {
        value = typeof fieldDef.defaultValue === 'function' 
          ? fieldDef.defaultValue() 
          : fieldDef.defaultValue;
      }
      
      sanitized[fieldName] = value;
    }
    
    return sanitized;
  }
  
  private static coerceType(value: any, fieldDef: FieldDefinition): any {
    if (value == null) return value;
    
    switch (fieldDef.type) {
      case 'number':
        return typeof value === 'string' ? parseFloat(value) : value;
        
      case 'boolean':
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true' || value === '1';
        }
        return Boolean(value);
        
      case 'datetime':
        return value instanceof Date ? value : new Date(value);
        
      case 'tags':
        if (typeof value === 'string') {
          try {
            return JSON.parse(value);
          } catch {
            return value.split(',').map(tag => tag.trim());
          }
        }
        return Array.isArray(value) ? value : [value];
        
      case 'json':
        return typeof value === 'string' ? JSON.parse(value) : value;
        
      default:
        return String(value);
    }
  }
}

// Input sanitization helpers
export class Sanitizer {
  static html(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }
  
  static sql(input: string): string {
    return input.replace(/['"\\;]/g, '\\$&');
  }
  
  static filename(input: string): string {
    return input
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_+|_+$/g, '');
  }
  
  static slug(input: string): string {
    return input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}