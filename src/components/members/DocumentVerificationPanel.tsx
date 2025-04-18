
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DocumentVerification } from '@/lib/database.types';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface DocumentVerificationPanelProps {
  societyMemberId: string;
  isCommitteeMember: boolean;
}

export const DocumentVerificationPanel = ({ societyMemberId, isCommitteeMember }: DocumentVerificationPanelProps) => {
  const [documents, setDocuments] = useState<DocumentVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [documentNumbers, setDocumentNumbers] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchDocuments();
  }, [societyMemberId]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('document_verification')
        .select('*')
        .eq('society_member_id', societyMemberId);

      if (error) throw error;
      setDocuments(data || []);
      const numbers: Record<string, string> = {};
      data?.forEach(doc => {
        if (doc.document_number) {
          numbers[doc.id] = doc.document_number;
        }
      });
      setDocumentNumbers(numbers);
    } catch (error: any) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load document verification status');
    } finally {
      setLoading(false);
    }
  };

  const updateDocumentStatus = async (documentId: string, verified: boolean) => {
    try {
      const { error } = await supabase
        .from('document_verification')
        .update({
          verified,
          verification_date: verified ? new Date().toISOString() : null,
          verified_by: verified ? (await supabase.auth.getUser()).data.user?.id : null,
          document_number: documentNumbers[documentId] || null
        })
        .eq('id', documentId);

      if (error) throw error;
      toast.success('Document status updated');
      fetchDocuments();
    } catch (error: any) {
      console.error('Error updating document:', error);
      toast.error('Failed to update document status');
    }
  };

  const handleDocumentNumberChange = (documentId: string, value: string) => {
    setDocumentNumbers(prev => ({
      ...prev,
      [documentId]: value
    }));
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium">Document Verification</h3>
      <div className="grid grid-cols-1 gap-4">
        {documents.map((doc) => (
          <div key={doc.id} className="flex items-center justify-between p-3 border rounded">
            <div className="flex items-center space-x-4">
              <Checkbox
                checked={doc.verified}
                disabled={!isCommitteeMember}
                onCheckedChange={(checked) => updateDocumentStatus(doc.id, checked as boolean)}
              />
              <span className="capitalize">{doc.document_type.replace(/_/g, ' ')}</span>
            </div>
            {doc.verified && (
              <Input
                className="w-48"
                placeholder="Document Number"
                value={documentNumbers[doc.id] || ''}
                onChange={(e) => handleDocumentNumberChange(doc.id, e.target.value)}
                disabled={!isCommitteeMember}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
