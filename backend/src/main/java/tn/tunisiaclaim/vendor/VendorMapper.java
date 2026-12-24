package tn.tunisiaclaim.vendor;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import tn.tunisiaclaim.vendor.dto.CreateVendorRequest;
import tn.tunisiaclaim.vendor.dto.VendorResponse;

@Mapper(componentModel = "spring")
public interface VendorMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "noteMoyenne", ignore = true)
    @Mapping(target = "nombreReclamations", ignore = true)
    @Mapping(target = "verifie", ignore = true)
    @Mapping(target = "verificationDemandee", ignore = true)
    @Mapping(target = "owner", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    OnlineVendor toEntity(CreateVendorRequest req);

    @Mapping(target = "ownerId", source = "owner.id")
    VendorResponse toResponse(OnlineVendor vendor);
}
