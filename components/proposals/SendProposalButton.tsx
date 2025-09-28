// src/components/proposals/SendProposalButton.tsx
import React, { useState } from 'react';
import useProposalStore from '@/store/proposalStore';
import { useSession } from 'next-auth/react';
import { Modal, Button, Form } from 'react-bootstrap';

interface SendProposalButtonProps {
  receiverId: number;
}

const SendProposalButton: React.FC<SendProposalButtonProps> = ({ receiverId }) => {
  const { data: session } = useSession();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { sendProposal, loading } = useProposalStore();
  
  const handleSendProposal = async () => {
    if (!session?.user?.id) return;
    
    await sendProposal(Number(session.user.id), receiverId, message);
    setIsModalOpen(false);
    setMessage('');
  };
  
  return (
    <>
      <Button 
        variant="primary" 
        onClick={() => setIsModalOpen(true)}
        className="px-4 py-2"
      >
        Send Proposal
      </Button>
      
      <Modal show={isModalOpen} onHide={() => setIsModalOpen(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Send Proposal</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group controlId="proposalMessage">
            <Form.Label className="visually-hidden">Proposal Message</Form.Label>
            <Form.Control
              as="textarea"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message to introduce yourself..."
              className="mb-3"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button 
            variant="secondary" 
            onClick={() => setIsModalOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSendProposal}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Sending...
              </>
            ) : 'Send'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default SendProposalButton;
