export enum SignalingEventType {
    CONNECTED = 'connected',

    REGISTER = 'register',
    REGISTERED = 'registered',

    REQUEST_ROOMS = 'request_rooms',
    ROOMS_LIST = 'rooms_list',

    CREATE_ROOM = 'create_room',
    ROOM_CREATED = 'room_created',

    JOIN = 'join',
    JOINED = 'joined',

    PEER_JOINED = 'peer_joined',
    PEER_LEFT = 'peer_left',
    PEER_UPDATE = 'peer_update',

    OFFER = 'offer',
    ANSWER = 'answer',
    ICE_CANDIDATE = 'ice_candidate',
}