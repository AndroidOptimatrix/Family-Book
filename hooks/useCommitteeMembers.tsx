import { useCallback, useEffect, useState } from 'react';
import { makeApiCall } from '../utils/http-helper';
import { CommitteeMember } from '../types/committee-member.types';

const isCommitteeMember = (value: unknown): value is CommitteeMember => {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const member = value as Record<string, unknown>;
    return (
        typeof member.id === 'string' &&
        typeof member.name === 'string' &&
        typeof member.city === 'string' &&
        typeof member.image === 'string' &&
        (typeof member.rank === 'number' || typeof member.rank === 'string')
    );
};

const isFailureResponse = (value: unknown): value is { result: 'fail'; msg?: string } => (
    !!value &&
    typeof value === 'object' &&
    'result' in value &&
    value.result === 'fail'
);

const useCommitteeMembers = () => {
    const [members, setMembers] = useState<CommitteeMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchMembers = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await makeApiCall('', { type: 'committee_member' });
            const data: unknown = response.DATA;

            if (!Array.isArray(data)) {
                throw new Error('Invalid committee member response');
            }

            const failure = data.find(isFailureResponse);

            if (failure) {
                throw new Error(failure.msg || 'Unable to load committee members');
            }

            const committeeMembers = data.filter(isCommitteeMember);
            if (data.length > 0 && committeeMembers.length === 0) {
                throw new Error('Invalid committee member data returned');
            }

            setMembers(committeeMembers);
        } catch (fetchError) {
            const message = fetchError instanceof Error
                ? fetchError.message
                : 'Unable to load committee members';
            setError(message);
            console.error('Failed to load committee members:', fetchError);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMembers();
    }, [fetchMembers]);

    return { members, loading, error, refetch: fetchMembers };
};

export default useCommitteeMembers;
