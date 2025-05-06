
import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PhoneCall, UserIcon, Phone, Edit, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Contact } from '@/lib/database.types';
import { UserRole } from '@/lib/types';

interface ContactTableProps {
  contacts: Contact[];
  groupedByType?: boolean;
  isAdmin: boolean;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}

const ContactTable = ({
  contacts,
  groupedByType = true,
  isAdmin,
  onEdit,
  onDelete
}: ContactTableProps) => {
  
  if (contacts.length === 0) {
    return (
      <div className="bg-card rounded-lg border p-8 text-center">
        <p className="text-muted-foreground">No contacts found. Add contacts to get started.</p>
      </div>
    );
  }
  
  if (groupedByType) {
    // Group contacts by type
    const groupedContacts = contacts.reduce((groups, contact) => {
      const group = groups[contact.type] || [];
      group.push(contact);
      groups[contact.type] = group;
      return groups;
    }, {} as Record<string, any[]>);
    
    return (
      <>
        {Object.keys(groupedContacts).map((type) => (
          <div key={type} className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">{type} Contacts</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groupedContacts[type].map((contact) => (
                <ContactCard 
                  key={contact.id} 
                  contact={contact}
                  isAdmin={isAdmin}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        ))}
      </>
    );
  }
  
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Emergency</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((contact) => (
            <TableRow key={contact.id}>
              <TableCell>
                <div>
                  <p className="font-medium">{contact.name}</p>
                  {contact.designation && (
                    <p className="text-sm text-muted-foreground">{contact.designation}</p>
                  )}
                </div>
              </TableCell>
              <TableCell>{contact.type}</TableCell>
              <TableCell>
                <a href={`tel:${contact.phone}`} className="flex items-center text-primary hover:underline">
                  <Phone className="h-4 w-4 mr-2" />
                  {contact.phone}
                </a>
              </TableCell>
              <TableCell>
                {contact.is_emergency ? (
                  <span className="inline-block px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">Emergency</span>
                ) : (
                  <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">Service</span>
                )}
              </TableCell>
              <TableCell>
                {isAdmin && (
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(contact)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDelete(contact)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

const ContactCard = ({ contact, isAdmin, onEdit, onDelete }) => {
  return (
    <div 
      key={contact.id} 
      className={`relative rounded-lg border p-4 hover:shadow-md transition-shadow ${
        contact.is_emergency ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <div className={`p-2 rounded-full ${
            contact.is_emergency ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
          }`}>
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="ml-3">
            <h4 className="font-medium text-base">{contact.name}</h4>
            {contact.designation && (
              <p className="text-sm text-muted-foreground">{contact.designation}</p>
            )}
          </div>
        </div>
        
        {isAdmin && (
          <div className="flex space-x-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(contact)}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDelete(contact)}>
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
      
      <div className="mt-3 pt-3 border-t">
        <a 
          href={`tel:${contact.phone}`} 
          className="flex items-center text-primary hover:underline"
        >
          <Phone className="h-4 w-4 mr-2" />
          {contact.phone}
        </a>
        
        {contact.address && (
          <p className="text-sm text-muted-foreground mt-1 truncate">
            {contact.address}
          </p>
        )}
        
        {contact.society && (
          <div className="mt-2">
            <span className="inline-block px-2 py-1 text-xs bg-primary/10 text-primary rounded">
              {contact.society.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactTable;
