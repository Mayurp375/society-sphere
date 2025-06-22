
import React from 'react';
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SocietyMember } from "@/lib/database.types";

interface MemberSelectionSectionProps {
  members: SocietyMember[];
  selectedMembers: string[];
  onMemberSelectionChange: (memberId: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
}

export const MemberSelectionSection: React.FC<MemberSelectionSectionProps> = ({
  members,
  selectedMembers,
  onMemberSelectionChange,
  onSelectAll,
}) => {
  const allSelected = members.length > 0 && selectedMembers.length === members.length;
  const someSelected = selectedMembers.length > 0 && selectedMembers.length < members.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <Checkbox
          id="selectAll"
          checked={allSelected}
          ref={(ref) => {
            if (ref) ref.indeterminate = someSelected;
          }}
          onCheckedChange={onSelectAll}
        />
        <Label htmlFor="selectAll" className="font-medium">
          Select All Members ({selectedMembers.length}/{members.length})
        </Label>
      </div>

      <div className="max-h-60 overflow-y-auto border rounded-md p-2 space-y-2">
        {members.map((member) => (
          <div key={member.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
            <Checkbox
              id={member.id}
              checked={selectedMembers.includes(member.id)}
              onCheckedChange={(checked) => onMemberSelectionChange(member.id, checked as boolean)}
            />
            <Label htmlFor={member.id} className="flex-1 cursor-pointer">
              <div className="flex justify-between items-center">
                <span>
                  {member.flat_owner_name || 'Unnamed'} - {member.wing_building_no ? `${member.wing_building_no}-` : ''}{member.flat_number}
                </span>
                <span className="text-sm text-gray-500">
                  {member.flat_area_sqft ? `${member.flat_area_sqft} sq ft` : 'Area not specified'}
                </span>
              </div>
            </Label>
          </div>
        ))}
      </div>
    </div>
  );
};
